import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../../app.js';
import { AppError } from '../../middleware/errorHandler.js';

const user = {
  id: '507f1f77bcf86cd799439011',
  name: 'Candidate User',
  email: 'candidate@example.com',
  role: 'candidate',
  isActive: true
};

function createTestService() {
  return {
    register: async (body) => ({ user: { ...user, name: body.name, email: body.email } }),
    login: async () => ({
      user,
      accessToken: 'test-access-token',
      refreshToken: `507f1f77bcf86cd799439012.${'a'.repeat(43)}`,
      refreshExpiresAt: new Date(Date.now() + 60_000)
    }),
    refresh: async () => ({
      user,
      accessToken: 'rotated-access-token',
      refreshToken: `507f1f77bcf86cd799439012.${'b'.repeat(43)}`,
      refreshExpiresAt: new Date(Date.now() + 60_000)
    }),
    logout: async () => {},
    logoutAll: vi.fn(async () => {}),
    authenticate: async (token) => {
      if (token !== 'test-access-token') {
        throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required');
      }
      return { user, sessionId: '507f1f77bcf86cd799439012' };
    }
  };
}

const origin = 'http://localhost:5173';

async function acquireCsrf(agent) {
  const response = await agent.get('/api/v1/auth/csrf').set('Origin', origin);
  return response.body.data.csrfToken;
}

function csrfRequest(requestBuilder, token, requestOrigin = origin) {
  return requestBuilder
    .set('Origin', requestOrigin)
    .set('X-CSRF-Token', token);
}

describe('authentication HTTP endpoints', () => {
  let agent;
  let authenticationService;

  beforeEach(() => {
    authenticationService = createTestService();
    agent = request.agent(createApp({ authenticationService }));
  });

  test('requires CSRF protection and rejects unapproved origins on mutations', async () => {
    const token = await acquireCsrf(agent);
    const missing = await agent.post('/api/v1/auth/register')
      .set('Origin', origin)
      .send({ name: 'Candidate', email: 'candidate@example.com', password: 'secure testing password' });
    const wrongOrigin = await csrfRequest(
      agent.post('/api/v1/auth/register'),
      token,
      'https://attacker.example'
    ).send({ name: 'Candidate', email: 'candidate@example.com', password: 'secure testing password' });

    expect(missing.status).toBe(403);
    expect(wrongOrigin.status).toBe(403);
    expect(missing.body.error.code).toBe('CSRF_VALIDATION_FAILED');
  });

  test('registers only approved fields and responds with the standard shape', async () => {
    const token = await acquireCsrf(agent);
    const response = await csrfRequest(agent.post('/api/v1/auth/register'), token)
      .send({ name: 'Candidate', email: 'candidate@example.com', password: 'secure testing password' });
    const roleInjection = await csrfRequest(agent.post('/api/v1/auth/register'), token)
      .send({ name: 'Candidate', email: 'candidate@example.com', password: 'secure testing password', role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ success: true, data: { user: { role: 'candidate' } } });
    expect(roleInjection.status).toBe(400);
    expect(roleInjection.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('sets HttpOnly auth cookies and does not expose tokens in the response body', async () => {
    const token = await acquireCsrf(agent);
    const response = await csrfRequest(agent.post('/api/v1/auth/login'), token)
      .send({ email: 'candidate@example.com', password: 'secure testing password' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.id).toBe(user.id);
    expect(response.body.data.accessToken).toBeUndefined();
    expect(response.headers['set-cookie'].some((cookie) => cookie.startsWith('cp_access=') && cookie.includes('HttpOnly'))).toBe(true);
    expect(response.headers['set-cookie'].some((cookie) => cookie.startsWith('cp_refresh=') && cookie.includes('Path=/api/v1/auth') && cookie.includes('HttpOnly'))).toBe(true);
  });

  test('requires authentication for /me and logout-all, then accepts the authenticated cookie', async () => {
    const unauthenticated = await agent.get('/api/v1/auth/me');
    const token = await acquireCsrf(agent);
    await csrfRequest(agent.post('/api/v1/auth/login'), token)
      .send({ email: 'candidate@example.com', password: 'secure testing password' });
    const currentUser = await agent.get('/api/v1/auth/me');
    const logoutAll = await csrfRequest(agent.post('/api/v1/auth/logout-all'), token)
      .send({ userId: '507f1f77bcf86cd799439099' });

    expect(unauthenticated.status).toBe(401);
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user.email).toBe(user.email);
    expect(logoutAll.status).toBe(400);

    expect(authenticationService.logoutAll).not.toHaveBeenCalled();
    const validLogoutAll = await csrfRequest(agent.post('/api/v1/auth/logout-all'), token);
    expect(validLogoutAll.status).toBe(200);
    expect(authenticationService.logoutAll).toHaveBeenCalledWith(user.id);
    expect(validLogoutAll.body.data.loggedOut).toBe(true);
  });

  test('refresh rotates cookie values without returning credentials in JSON', async () => {
    const token = await acquireCsrf(agent);
    await csrfRequest(agent.post('/api/v1/auth/login'), token)
      .send({ email: 'candidate@example.com', password: 'secure testing password' });
    const response = await csrfRequest(agent.post('/api/v1/auth/refresh'), token);

    expect(response.status).toBe(200);
    expect(response.body.data.refreshToken).toBeUndefined();
    expect(response.headers['set-cookie'].some((cookie) => cookie.includes('rotated-access-token'))).toBe(true);
  });

  test('returns the standard rate-limit error after repeated login attempts', async () => {
    const token = await acquireCsrf(agent);
    const responses = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      responses.push(await csrfRequest(agent.post('/api/v1/auth/login'), token)
        .send({ email: 'candidate@example.com', password: 'wrong-password' }));
    }
    expect(responses.some((response) => response.status === 429)).toBe(true);
    expect(responses.find((response) => response.status === 429).body.error.code).toBe('RATE_LIMITED');
  });
});
