import crypto from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import IORedis from 'ioredis';
import { Queue, Worker } from 'bullmq';
import request from 'supertest';
import pino from 'pino';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { hashPassword } from '../auth/password.js';
import { RefreshSession } from '../auth/models/RefreshSession.js';
import { User } from '../auth/models/User.js';
import { Resume } from './models/Resume.js';
import { resumeRepository } from './resume.repository.js';
import { createResumeService } from './resume.service.js';
import { createLocalStorageProvider } from './storage.js';
import { resolveDisposableMongoUri } from '../../test/testDatabase.js';
import { resolveDisposableRedisUrl } from '../../test/testRedis.js';
import { createPendingResumeDispatcher } from '../../../../worker/src/resumeDispatcher.js';
import { createResumeProcessor } from '../../../../worker/src/resumeProcessor.js';

const mongoUri = resolveDisposableMongoUri('MONGO_URI_RESUME_TEST', 'careerpilot_resume_test');
const redisUrl = resolveDisposableRedisUrl();
const describeIntegration = mongoUri && redisUrl ? describe : describe.skip;
const origin = process.env.CLIENT_URL || 'http://localhost:5173';
const testLogger = pino({ enabled: false });

function createPdfFixture() {
  return Buffer.from('%PDF-1.7\nsynthetic test document');
}

async function waitForResume(resumeId, predicate, timeoutMs = 10000) {
  const endTime = Date.now() + timeoutMs;
  while (Date.now() < endTime) {
    const resume = await Resume.findById(resumeId).exec();
    if (resume && predicate(resume)) return resume;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Resume did not reach the expected test state');
}

describeIntegration('resume MongoDB and Redis integration', () => {
  let storageRoot;
  let storage;
  let queueName;
  let queueConnection;
  let queue;
  let workerConnection;
  let worker;
  let dispatcher;
  let app;
  let resumeService;

  beforeAll(async () => {
    await mongoose.connect(mongoUri);
    await Promise.all([User.init(), RefreshSession.init(), Resume.init()]);
    const probe = new IORedis(redisUrl, { lazyConnect: true });
    await probe.connect();
    await probe.ping();
    await probe.quit();
  });

  beforeEach(async () => {
    await Promise.all([
      Resume.deleteMany({}),
      RefreshSession.deleteMany({}),
      User.deleteMany({})
    ]);
    storageRoot = await mkdtemp(path.join(os.tmpdir(), 'careerpilot-resume-integration-'));
    storage = createLocalStorageProvider(storageRoot);
    queueName = `careerpilot-resume-test-${crypto.randomUUID()}`;
    queueConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    queue = new Queue(queueName, { connection: queueConnection });
    await queue.waitUntilReady();
    resumeService = createResumeService(
      resumeRepository,
      storage,
      async () => {
        throw Object.assign(new Error('Simulated Redis outage'), { code: 'ECONNREFUSED' });
      }
    );
    app = createApp({ resumeService });
  });

  afterEach(async () => {
    dispatcher?.close();
    if (worker) await worker.close();
    if (workerConnection && workerConnection.status !== 'end') await workerConnection.quit();
    if (queue) {
      await queue.obliterate({ force: true });
      await queue.close();
    }
    if (queueConnection && queueConnection.status !== 'end') await queueConnection.quit();
    await Promise.all([
      Resume.deleteMany({}),
      RefreshSession.deleteMany({}),
      User.deleteMany({})
    ]);
    if (storageRoot) await rm(storageRoot, { recursive: true, force: true });
    worker = undefined;
    workerConnection = undefined;
    queue = undefined;
    queueConnection = undefined;
    dispatcher = undefined;
    storageRoot = undefined;
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  async function loginAs(email) {
    await User.create({
      name: 'Resume Test User',
      email,
      passwordHash: await hashPassword('secure testing password'),
      role: 'candidate',
      isActive: true
    });
    const agent = request.agent(app);
    const csrf = await agent.get('/api/v1/auth/csrf').set('Origin', origin);
    const loggedIn = await agent.post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrf.body.data.csrfToken)
      .send({ email, password: 'secure testing password' });
    expect(loggedIn.status).toBe(200);
    return { agent, csrfToken: csrf.body.data.csrfToken };
  }

  async function uploadPending(agent, csrfToken) {
    return agent.post('/api/v1/resumes')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .attach('resume', createPdfFixture(), {
        filename: 'synthetic-resume.pdf',
        contentType: 'application/pdf'
      });
  }

  function createDispatcher() {
    dispatcher = createPendingResumeDispatcher({
      Resume,
      queue,
      connection: queueConnection,
      logger: testLogger,
      attempts: 2,
      retryDelayMs: 50,
      intervalMs: 60000
    });
    return dispatcher;
  }

  async function startWorker(
    extractText = async () => 'Synthetic resume evidence, with no private information.',
    workerEnv = { ...env, AI_PROVIDER: 'disabled', AI_API_KEY: undefined },
    parseWithAI = vi.fn()
  ) {
    workerConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    worker = new Worker(queueName, createResumeProcessor({
      Resume,
      env: workerEnv,
      extractText,
      parseWithAI,
      logger: testLogger
    }), { connection: workerConnection, concurrency: 1 });
    await worker.waitUntilReady();
  }

  test('persists an authenticated upload through Redis downtime, then dispatches and processes it', async () => {
    const owner = await loginAs('resume-owner@example.test');
    const outsider = await loginAs('resume-outsider@example.test');
    const uploaded = await uploadPending(owner.agent, owner.csrfToken);

    expect(uploaded.status).toBe(202);
    expect(uploaded.body.data.processingQueued).toBe(false);
    expect(uploaded.body.data.resume.status).toBe('pending');
    expect(uploaded.body.data.resume.error.code).toBe('QUEUE_UNAVAILABLE');
    expect(uploaded.body.data.resume).not.toHaveProperty('storageKey');
    expect(uploaded.body.data.resume).not.toHaveProperty('processingAttemptId');

    const resumeId = uploaded.body.data.resume._id;
    const stored = await Resume.findById(resumeId).exec();
    expect(stored.userId.toString()).toBe((await User.findOne({ email: 'resume-owner@example.test' }))._id.toString());
    expect(await storage.objectExists(stored.storageKey)).toBe(true);

    const [detail, download, retry, deletion] = await Promise.all([
      outsider.agent.get(`/api/v1/resumes/${resumeId}`),
      outsider.agent.get(`/api/v1/resumes/${resumeId}/download`),
      outsider.agent.post(`/api/v1/resumes/${resumeId}/retry`)
        .set('Origin', origin)
        .set('X-CSRF-Token', outsider.csrfToken),
      outsider.agent.delete(`/api/v1/resumes/${resumeId}`)
        .set('Origin', origin)
        .set('X-CSRF-Token', outsider.csrfToken)
    ]);
    expect([detail.status, download.status, retry.status, deletion.status]).toEqual([404, 404, 404, 404]);
    expect(await Resume.exists({ _id: resumeId })).toBeTruthy();

    await startWorker();
    const activeDispatcher = createDispatcher();
    await Promise.all([activeDispatcher.dispatch(), activeDispatcher.dispatch()]);
    const jobId = `resume-${resumeId}-${stored.processingAttemptId}`;
    const job = await queue.getJob(jobId);
    expect(job.data).toEqual({
      type: 'resume.process',
      resumeId,
      userId: stored.userId.toString(),
      processingAttemptId: stored.processingAttemptId,
      processingVersion: stored.processingVersion
    });
    const completed = await waitForResume(resumeId, (resume) => resume.status === 'completed');
    expect(completed.extractedText).toContain('Synthetic resume evidence');
    expect(completed.parsingStatus).toBe('unavailable');

    const ownerDetail = await owner.agent.get(`/api/v1/resumes/${resumeId}`);
    expect(ownerDetail.status).toBe(200);
    expect(ownerDetail.body.data.resume.extractedText).toContain('Synthetic resume evidence');

    const removed = await owner.agent.delete(`/api/v1/resumes/${resumeId}`)
      .set('Origin', origin)
      .set('X-CSRF-Token', owner.csrfToken);
    expect(removed.status).toBe(200);
    expect(await Resume.exists({ _id: resumeId })).toBeNull();
    expect(await storage.objectExists(stored.storageKey)).toBe(false);
  });

  test('worker restart recovery dispatches pending work and stable IDs prevent duplicates', async () => {
    const owner = await loginAs('resume-restart@example.test');
    const uploaded = await uploadPending(owner.agent, owner.csrfToken);
    const resumeId = uploaded.body.data.resume._id;
    const record = await Resume.findById(resumeId).exec();
    const jobId = `resume-${resumeId}-${record.processingAttemptId}`;

    createDispatcher();
    await Promise.all([dispatcher.dispatch(), dispatcher.dispatch()]);
    expect(await queue.getJob(jobId)).toBeTruthy();
    dispatcher.close();
    dispatcher = undefined;

    createDispatcher();
    await dispatcher.dispatch();
    expect(await queue.getJob(jobId)).toBeTruthy();
    await startWorker();
    const completed = await waitForResume(resumeId, (resume) => resume.status === 'completed');
    expect(completed.processingVersion).toBe(record.processingVersion);
    expect(await queue.getJob(jobId)).toBeTruthy();
  });

  test('retries transient worker failures and ignores stale processing attempts', async () => {
    const owner = await loginAs('resume-retry@example.test');
    const uploaded = await uploadPending(owner.agent, owner.csrfToken);
    const resumeId = uploaded.body.data.resume._id;
    const stored = await Resume.findById(resumeId).exec();
    const extractText = vi.fn()
      .mockRejectedValueOnce(Object.assign(new Error('Temporary extraction outage'), { retryable: true }))
      .mockResolvedValue('Synthetic resume content after retry.');

    await startWorker(extractText);
    createDispatcher();
    await dispatcher.dispatch();

    const completed = await waitForResume(resumeId, (resume) => resume.status === 'completed');
    expect(extractText).toHaveBeenCalledTimes(2);
    expect(completed.extractedText).toContain('after retry');

    const processor = createResumeProcessor({
      Resume,
      env: { ...env, AI_PROVIDER: 'disabled', AI_API_KEY: undefined },
      extractText,
      parseWithAI: vi.fn(),
      logger: testLogger
    });
    const staleResult = await processor({
      id: 'stale-job',
      name: 'resume.process',
      data: {
        type: 'resume.process',
        resumeId,
        userId: stored.userId.toString(),
        processingAttemptId: 'stale-attempt',
        processingVersion: stored.processingVersion - 1
      }
    });
    expect(staleResult).toEqual({ ignored: true });
    expect((await Resume.findById(resumeId)).status).toBe('completed');
    expect(extractText).toHaveBeenCalledTimes(2);
  });

  test('retry endpoint creates a new pending attempt without exposing the internal attempt ID', async () => {
    const owner = await loginAs('resume-retry-api@example.test');
    const uploaded = await uploadPending(owner.agent, owner.csrfToken);
    const resumeId = uploaded.body.data.resume._id;
    await Resume.updateOne({ _id: resumeId }, {
      $set: { status: 'failed', error: { code: 'PROCESSING_FAILED', message: 'Retryable failure', retryable: true } }
    });

    const retried = await owner.agent.post(`/api/v1/resumes/${resumeId}/retry`)
      .set('Origin', origin)
      .set('X-CSRF-Token', owner.csrfToken);
    expect(retried.status).toBe(202);
    expect(retried.body.data.resume.status).toBe('pending');
    expect(retried.body.data.resume).not.toHaveProperty('processingAttemptId');
    expect((await Resume.findById(resumeId)).processingVersion).toBe(2);
  });

  test('does not send extracted text to AI after a concurrent deletion tombstone', async () => {
    const owner = await loginAs('resume-delete-race@example.test');
    const uploaded = await uploadPending(owner.agent, owner.csrfToken);
    const resumeId = uploaded.body.data.resume._id;
    const parseWithAI = vi.fn();
    const extractText = vi.fn(async () => {
      await Resume.updateOne({ _id: resumeId }, { $set: { status: 'deleting' } });
      return 'Synthetic private resume text.';
    });

    await startWorker(extractText, { ...env, AI_PROVIDER: 'openai-compatible', AI_API_KEY: 'test-key' }, parseWithAI);
    createDispatcher();
    await dispatcher.dispatch();

    const jobId = `resume-${resumeId}-${(await Resume.findById(resumeId)).processingAttemptId}`;
    const job = await queue.getJob(jobId);
    const endTime = Date.now() + 10000;
    while (Date.now() < endTime && await job.getState() !== 'completed') {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    expect(await job.getState()).toBe('completed');
    expect(extractText).toHaveBeenCalledTimes(1);
    expect(parseWithAI).not.toHaveBeenCalled();
    expect((await Resume.findById(resumeId)).status).toBe('deleting');
  });

  test('does not enqueue a resume deleted before Redis recovery', async () => {
    const owner = await loginAs('resume-delete@example.test');
    const uploaded = await uploadPending(owner.agent, owner.csrfToken);
    const resumeId = uploaded.body.data.resume._id;
    const record = await Resume.findById(resumeId).exec();

    const deletion = await owner.agent.delete(`/api/v1/resumes/${resumeId}`)
      .set('Origin', origin)
      .set('X-CSRF-Token', owner.csrfToken);
    expect(deletion.status).toBe(200);
    expect(await storage.objectExists(record.storageKey)).toBe(false);

    createDispatcher();
    await dispatcher.dispatch();
    expect(await queue.getJob(`resume-${resumeId}-${record.processingAttemptId}`)).toBeFalsy();
  });

  test('creates expected ownership and processing indexes', async () => {
    const indexes = await Resume.collection.indexes();
    const names = indexes.map((index) => index.name);
    expect(names).toContain('resume_owner_created');
    expect(names).toContain('resume_owner_status');
    expect(names).toContain('resume_owner_checksum');
    expect(names).toContain('resume_processing_attempt');
  });

  test('paginates resume metadata without returning text or internal storage identifiers', async () => {
    const owner = await loginAs('resume-list@example.test');
    await uploadPending(owner.agent, owner.csrfToken);

    const response = await owner.agent.get('/api/v1/resumes?page=1&limit=1');
    expect(response.status).toBe(200);
    expect(response.body.data.resumes).toHaveLength(1);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 1, total: 1 });
    expect(response.body.data.resumes[0]).not.toHaveProperty('storageKey');
    expect(response.body.data.resumes[0]).not.toHaveProperty('extractedText');
    expect(response.body.data.resumes[0]).not.toHaveProperty('processingAttemptId');
  });
});
