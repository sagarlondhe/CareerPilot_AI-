import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { hashPassword } from './password.js';
import { RefreshSession } from './models/RefreshSession.js';
import { User } from './models/User.js';
import { resolveDisposableMongoUri } from '../../test/testDatabase.js';

const mongoUri = resolveDisposableMongoUri('MONGO_URI_AUTH_TEST', 'careerpilot_auth_test');
const describeMongo = mongoUri ? describe : describe.skip;
const origin = process.env.CLIENT_URL || 'http://localhost:5173';

describeMongo('MongoDB-backed authentication integration', () => {
  const app = createApp();

  beforeAll(async () => {
    await mongoose.connect(mongoUri);
    await Promise.all([User.init(), RefreshSession.init()]);
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({})]);
  });

  afterAll(async () => {
    try {
      if (mongoose.connection.readyState === 1) {
        await Promise.all([User.deleteMany({}), RefreshSession.deleteMany({})]);
      }
    } finally {
      await mongoose.disconnect();
    }
  });

  async function createAgent() {
    const agent = request.agent(app);
    const csrfResponse = await agent.get('/api/v1/auth/csrf').set('Origin', origin);
    return { agent, csrfToken: csrfResponse.body.data.csrfToken };
  }

  async function register(agent, csrfToken, email = 'candidate@example.com') {
    return agent.post('/api/v1/auth/register')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Candidate User', email, password: 'secure testing password' });
  }

  async function login(agent, csrfToken, email = 'candidate@example.com') {
    return agent.post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .send({ email, password: 'secure testing password' });
  }

  async function seedUser(email) {
    await User.create({
      name: 'Candidate User',
      email,
      passwordHash: await hashPassword('secure testing password'),
      role: 'candidate',
      isActive: true
    });
  }

  test('normalizes and uniquely indexes email while rejecting role elevation', async () => {
    const { agent, csrfToken } = await createAgent();
    const created = await agent.post('/api/v1/auth/register')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Candidate User', email: ' CANDIDATE@example.com ', password: 'secure testing password' });
    const duplicate = await register(agent, csrfToken);
    const elevated = await agent.post('/api/v1/auth/register')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Candidate User', email: 'admin@example.com', password: 'secure testing password', role: 'admin' });
    const stored = await User.findOne({ email: 'candidate@example.com' });

    expect(created.status).toBe(201);
    expect(created.body.data.user).toMatchObject({ email: 'candidate@example.com', role: 'candidate' });
    expect(created.body.data.user.passwordHash).toBeUndefined();
    expect(duplicate.status).toBe(409);
    expect(elevated.status).toBe(400);
    expect(stored.passwordHash).toBeUndefined();
  });

  test('returns generic login errors and authenticates only active users', async () => {
    const { agent, csrfToken } = await createAgent();
    const unknown = await login(agent, csrfToken, 'unknown@example.com');
    await register(agent, csrfToken);
    const wrongPassword = await agent.post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'candidate@example.com', password: 'incorrect password' });
    const missingAccess = await agent.get('/api/v1/auth/me');
    const invalidAccess = await request(app).get('/api/v1/auth/me').set('Cookie', 'cp_access=malformed');
    const loggedIn = await login(agent, csrfToken);
    const currentUser = await agent.get('/api/v1/auth/me');
    await User.updateOne({ email: 'candidate@example.com' }, { $set: { isActive: false } });
    const inactiveUser = await agent.get('/api/v1/auth/me');
    await User.deleteOne({ email: 'candidate@example.com' });
    const deletedUser = await agent.get('/api/v1/auth/me');

    expect(unknown.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' });
    expect(wrongPassword.body.error).toEqual(unknown.body.error);
    expect(missingAccess.status).toBe(401);
    expect(invalidAccess.status).toBe(401);
    expect(loggedIn.status).toBe(200);
    expect(currentUser.body.data.user.email).toBe('candidate@example.com');
    expect(inactiveUser.status).toBe(401);
    expect(deletedUser.status).toBe(401);
  });

  test('rotates refresh credentials and revokes a session on old-token reuse', async () => {
    const { agent, csrfToken } = await createAgent();
    await register(agent, csrfToken);
    const loginResponse = await login(agent, csrfToken);
    const oldRefreshCookie = loginResponse.headers['set-cookie']
      .find((cookie) => cookie.startsWith('cp_refresh='))
      .split(';')[0]
      .slice('cp_refresh='.length);
    const rotated = await agent.post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken);
    const reusedOldToken = await request(app).post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .set('Cookie', `cp_csrf=${csrfToken}; cp_refresh=${oldRefreshCookie}`);
    const sessionId = oldRefreshCookie.split('.')[0];
    const storedSession = await RefreshSession.findById(sessionId);

    expect(rotated.status).toBe(200);
    expect(rotated.headers['set-cookie'].some((cookie) => cookie.startsWith('cp_refresh='))).toBe(true);
    expect(reusedOldToken.status).toBe(401);
    expect(storedSession.revokedAt).toBeInstanceOf(Date);
  });

  test('atomically handles concurrent refresh requests as rotation plus replay', async () => {
    const { agent, csrfToken } = await createAgent();
    await seedUser('concurrent-refresh@example.com');
    const loginResponse = await login(agent, csrfToken, 'concurrent-refresh@example.com');
    const refreshCredential = loginResponse.headers['set-cookie']
      .find((cookie) => cookie.startsWith('cp_refresh='))
      .split(';')[0]
      .slice('cp_refresh='.length);
    const cookie = `cp_csrf=${csrfToken}; cp_refresh=${refreshCredential}`;
    const makeRefreshRequest = () => request(app).post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken)
      .set('Cookie', cookie);

    const results = await Promise.all([makeRefreshRequest(), makeRefreshRequest()]);
    const statuses = results.map((result) => result.status).sort();
    const sessionId = refreshCredential.split('.')[0];
    const session = await RefreshSession.findById(sessionId);

    expect(statuses).toEqual([200, 401]);
    expect(session.revokedAt).toBeInstanceOf(Date);
  });

  test('revokes sessions at the configured rotation cap instead of growing history indefinitely', async () => {
    const { agent, csrfToken } = await createAgent();
    await seedUser('rotation-cap@example.com');
    const loginResponse = await login(agent, csrfToken, 'rotation-cap@example.com');
    const refreshCredential = loginResponse.headers['set-cookie']
      .find((cookie) => cookie.startsWith('cp_refresh='))
      .split(';')[0]
      .slice('cp_refresh='.length);
    const sessionId = refreshCredential.split('.')[0];
    await RefreshSession.updateOne(
      { _id: sessionId },
      { $set: { rotationCount: env.MAX_REFRESH_ROTATIONS } }
    );

    const refresh = await agent.post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrfToken);
    const session = await RefreshSession.findById(sessionId);

    expect(refresh.status).toBe(401);
    expect(session.revokedAt).toBeInstanceOf(Date);
  });

  test('logout and logout-all revoke sessions without affecting another user', async () => {
    const first = await createAgent();
    await seedUser('first@example.com');
    await login(first.agent, first.csrfToken, 'first@example.com');
    const firstLogout = await first.agent.post('/api/v1/auth/logout')
      .set('Origin', origin)
      .set('X-CSRF-Token', first.csrfToken);
    expect(firstLogout.status).toBe(200);
    expect(firstLogout.headers['set-cookie'].some((cookie) => cookie.startsWith('cp_access=') && cookie.includes('1970'))).toBe(true);
    expect((await first.agent.get('/api/v1/auth/me')).status).toBe(401);

    const owner = await createAgent();
    await seedUser('owner@example.com');
    await login(owner.agent, owner.csrfToken, 'owner@example.com');
    const other = await createAgent();
    await seedUser('other@example.com');
    await login(other.agent, other.csrfToken, 'other@example.com');

    const logoutAll = await owner.agent.post('/api/v1/auth/logout-all')
      .set('Origin', origin)
      .set('X-CSRF-Token', owner.csrfToken);
    const ownerRefresh = await owner.agent.post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-CSRF-Token', owner.csrfToken);
    const otherRefresh = await other.agent.post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-CSRF-Token', other.csrfToken);

    expect(logoutAll.status).toBe(200);
    expect(ownerRefresh.status).toBe(401);
    expect(otherRefresh.status).toBe(200);
  });
});
