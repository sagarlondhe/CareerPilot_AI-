import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import mongoose from 'mongoose';
import pino from 'pino';
import { createPendingResumeDispatcher } from './resumeDispatcher.js';
import { createResumeProcessor } from './resumeProcessor.js';
import { createResumeTextExtractor } from './documentExtraction.js';
import { createResumeParser } from './resumeAI.js';

const logger = pino({ level: 'info' });
const connection = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
  maxRetriesPerRequest: null
});
let redisOutageLogged = false;
connection.on('error', (error) => {
  if (redisOutageLogged) return;
  redisOutageLogged = true;
  logger.warn({ errorCode: error.code }, 'Resume worker Redis connection error');
});
connection.on('ready', () => {
  redisOutageLogged = false;
});

const [{ Resume }, { createLocalStorageProvider }, { env }] = await Promise.all([
  import('../../server/src/modules/resume/models/Resume.js'),
  import('../../server/src/modules/resume/storage.js'),
  import('../../server/src/config/env.js')
]);

const storage = createLocalStorageProvider();
const extractText = createResumeTextExtractor(storage);
const parseWithAI = createResumeParser(env);

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/careerpilot');

const resumeQueue = new Queue(env.RESUME_QUEUE_NAME, { connection });
const worker = new Worker(env.RESUME_QUEUE_NAME, createResumeProcessor({
  Resume,
  env,
  extractText,
  parseWithAI,
  logger
}), {
  connection,
  concurrency: env.RESUME_QUEUE_CONCURRENCY
});
const pendingDispatcher = createPendingResumeDispatcher({
  Resume,
  queue: resumeQueue,
  connection,
  logger,
  attempts: env.RESUME_RETRY_ATTEMPTS,
  retryDelayMs: env.RESUME_RETRY_DELAY_MS
});
pendingDispatcher.start();

logger.info({ queue: env.RESUME_QUEUE_NAME }, 'CareerPilot resume worker started');

const shutdown = async () => {
  pendingDispatcher.close();
  await worker.close();
  await resumeQueue.close();
  await connection.quit();
  await mongoose.disconnect();
  process.exit(0);
};

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
