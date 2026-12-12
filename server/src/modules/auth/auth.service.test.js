import mongoose from 'mongoose';
import { describe, expect, test } from 'vitest';
import { createAuthService } from './auth.service.js';
import { parseRefreshCredential } from './refreshTokens.js';

function createMemoryRepository() {
  const users = new Map();
  const sessions = new Map();

  return {
    users,
    sessions,
    async createUser(fields) {
      if (users.has(fields.email)) {
        const duplicate = new Error('duplicate key');
        duplicate.code = 11000;
        duplicate.keyPattern = { email: 1 };
        throw duplicate;
      }
      const user = { _id: new mongoose.Types.ObjectId(), ...fields, createdAt: new Date() };
      users.set(user.email, user);
      return user;
    },
    async findUserByEmail(email) {
      return users.get(email) || null;
    },
    async findUserById(userId) {
      return [...users.values()].find((user) => user._id.toString() === userId.toString()) || null;
    },
    async createSession(fields) {
      const session = {
        ...fields,
        _id: fields._id.toString(),
        rotatedRefreshTokenHashes: [],
        revokedAt: null,
        rotationCount: 0
      };
      sessions.set(session._id, session);
      return session;
    },
    async findActiveSession(sessionId, userId, now) {
      const session = sessions.get(sessionId);
      if (!session || session.userId.toString() !== userId
        || session.revokedAt || session.expiresAt <= now) return null;
      return session;
    },
    async rotateSession(sessionId, currentHash, nextHash, now) {
      const session = sessions.get(sessionId);
      if (!session || session.revokedAt || session.expiresAt <= now) return null;
      if (session.currentRefreshTokenHash === currentHash) {
        session.rotatedRefreshTokenHashes.push(currentHash);
        session.currentRefreshTokenHash = nextHash;
        session.rotationCount += 1;
        session.lastUsedAt = now;
        return { session, reused: false };
      }
      if (session.rotatedRefreshTokenHashes.includes(currentHash)) {
        session.revokedAt = now;
        return { session: null, reused: true };
      }
      return null;
    },
    async revokeSessionWithCredential(sessionId, tokenHash, now) {
      const session = sessions.get(sessionId);
      if (session && (session.currentRefreshTokenHash === tokenHash
        || session.rotatedRefreshTokenHashes.includes(tokenHash))) {
        session.revokedAt = now;
      }
    },
    async revokeAllUserSessions(userId, now) {
      for (const session of sessions.values()) {
        if (session.userId.toString() === userId) session.revokedAt = now;
      }
    },
    async revokeSession(sessionId, now) {
      const session = sessions.get(sessionId);
      if (session) session.revokedAt = now;
    }
  };
}

async function registeredService() {
  const repository = createMemoryRepository();
  const service = createAuthService(repository);
  const registration = await service.register({
    name: 'Candidate User',
    email: 'candidate@example.com',
    password: 'secure testing password'
  });
  const user = await repository.findUserByEmail('candidate@example.com');
  return { repository, service, registration, user };
}

describe('authentication service', () => {
  test('registers a sanitized candidate and maps duplicate email safely', async () => {
    const { service, registration } = await registeredService();
    expect(registration.user.role).toBe('candidate');
    expect(registration.user.passwordHash).toBeUndefined();
    await expect(service.register({
      name: 'Another Candidate',
      email: 'candidate@example.com',
      password: 'another secure password'
    })).rejects.toMatchObject({ statusCode: 409, code: 'EMAIL_ALREADY_REGISTERED' });
  });

  test('uses the same credential error for unknown email and a bad password', async () => {
    const { service } = await registeredService();
    const [unknown, incorrect] = await Promise.all([
      service.login({ email: 'missing@example.com', password: 'wrong-password' }).catch((error) => error),
      service.login({ email: 'candidate@example.com', password: 'wrong-password' }).catch((error) => error)
    ]);

    expect(unknown).toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    expect(incorrect).toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('rotates refresh credentials and revokes a session when an old token is reused', async () => {
    const { service, repository } = await registeredService();
    const login = await service.login({
      email: 'candidate@example.com',
      password: 'secure testing password'
    });
    const sessionId = parseRefreshCredential(login.refreshToken).sessionId;
    expect(repository.sessions.get(sessionId).currentRefreshTokenHash).not.toBe(login.refreshToken);
    const rotated = await service.refresh(login.refreshToken);

    expect(rotated.refreshToken).not.toBe(login.refreshToken);
    expect(repository.sessions.get(sessionId).rotationCount).toBe(1);
    await expect(service.refresh(login.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_SESSION'
    });
    expect(repository.sessions.get(sessionId).revokedAt).toBeInstanceOf(Date);
    await expect(service.refresh(rotated.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_SESSION'
    });
  });

  test('revokes sessions on logout and logout-all and rejects their access tokens', async () => {
    const { service, user, repository } = await registeredService();
    const first = await service.login({ email: user.email, password: 'secure testing password' });
    const second = await service.login({ email: user.email, password: 'secure testing password' });

    await service.logout(undefined, first.accessToken);
    await expect(service.authenticate(first.accessToken)).rejects.toMatchObject({ statusCode: 401 });
    await service.logoutAll(user._id.toString());
    await expect(service.refresh(second.refreshToken)).rejects.toMatchObject({ statusCode: 401 });
    expect([...repository.sessions.values()].every((session) => session.revokedAt)).toBe(true);
  });

  test('rejects inactive users and expired sessions', async () => {
    const { service, user, repository } = await registeredService();
    const login = await service.login({ email: user.email, password: 'secure testing password' });
    user.isActive = false;
    await expect(service.authenticate(login.accessToken)).rejects.toMatchObject({ statusCode: 401 });
    user.isActive = true;

    const sessionId = parseRefreshCredential(login.refreshToken).sessionId;
    repository.sessions.get(sessionId).expiresAt = new Date(Date.now() - 1000);
    await expect(service.refresh(login.refreshToken)).rejects.toMatchObject({ statusCode: 401 });
  });
});
