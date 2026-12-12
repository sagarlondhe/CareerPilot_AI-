import mongoose from 'mongoose';
import { AppError } from '../../middleware/errorHandler.js';
import { env } from '../../config/env.js';
import { authRepository } from './auth.repository.js';
import { createAccessToken, verifyAccessToken } from './accessTokens.js';
import { hashPassword, verifyPassword, verifyUnknownAccountPassword } from './password.js';
import {
  createRefreshCredential,
  hashRefreshSecret,
  parseRefreshCredential
} from './refreshTokens.js';

function safeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}

function invalidCredentials() {
  return new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
}

function invalidSession() {
  return new AppError(401, 'INVALID_SESSION', 'Authentication session is invalid or expired');
}

export function createAuthService(repository = authRepository) {
  async function createSessionForUser(user) {
    const sessionId = new mongoose.Types.ObjectId();
    const { credential, secretHash } = createRefreshCredential(sessionId.toString());
    const expiresAt = new Date(Date.now() + env.REFRESH_SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
    await repository.createSession({
      _id: sessionId,
      userId: user._id,
      currentRefreshTokenHash: secretHash,
      rotatedRefreshTokenHashes: [],
      expiresAt
    });
    return {
      accessToken: await createAccessToken(user._id.toString(), sessionId.toString()),
      refreshToken: credential,
      refreshExpiresAt: expiresAt
    };
  }

  return {
    async register({ name, email, password }) {
      const passwordHash = await hashPassword(password);
      try {
        const user = await repository.createUser({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          passwordHash,
          role: 'candidate',
          isActive: true
        });
        return { user: safeUser(user) };
      } catch (error) {
        if (error?.code === 11000 && (error.keyPattern?.email || error.keyValue?.email)) {
          throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists');
        }
        throw error;
      }
    },

    async login({ email, password }) {
      const user = await repository.findUserByEmail(email.trim().toLowerCase());
      const matches = user
        ? await verifyPassword(password, user.passwordHash)
        : await verifyUnknownAccountPassword(password);
      if (!user || !matches || !user.isActive) throw invalidCredentials();

      const session = await createSessionForUser(user);
      return { user: safeUser(user), ...session };
    },

    async refresh(credential) {
      const parsed = parseRefreshCredential(credential);
      if (!parsed) throw invalidSession();

      const now = new Date();
      const next = createRefreshCredential(parsed.sessionId);
      const rotation = await repository.rotateSession(
        parsed.sessionId,
        hashRefreshSecret(parsed.secret),
        next.secretHash,
        now
      );
      if (!rotation?.session) throw invalidSession();

      const user = await repository.findUserById(rotation.session.userId);
      if (!user || !user.isActive) {
        await repository.revokeSession(parsed.sessionId, now);
        throw invalidSession();
      }

      return {
        user: safeUser(user),
        accessToken: await createAccessToken(user._id.toString(), parsed.sessionId),
        refreshToken: next.credential,
        refreshExpiresAt: rotation.session.expiresAt
      };
    },

    async logout(credential, accessToken) {
      const parsed = parseRefreshCredential(credential);
      const now = new Date();
      if (parsed) {
        await repository.revokeSessionWithCredential(
          parsed.sessionId,
          hashRefreshSecret(parsed.secret),
          now
        );
      }
      const claims = await verifyAccessToken(accessToken);
      if (claims) await repository.revokeSession(claims.sessionId, now);
    },

    async logoutAll(userId) {
      await repository.revokeAllUserSessions(userId, new Date());
    },

    async authenticate(accessToken) {
      if (!accessToken) {
        throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required');
      }
      const claims = await verifyAccessToken(accessToken);
      if (!claims) {
        throw new AppError(401, 'INVALID_ACCESS_TOKEN', 'Authentication token is invalid or expired');
      }

      const [session, user] = await Promise.all([
        repository.findActiveSession(claims.sessionId, claims.userId, new Date()),
        repository.findUserById(claims.userId)
      ]);
      if (!session || !user || !user.isActive) {
        throw new AppError(401, 'INVALID_SESSION', 'Authentication session is invalid or expired');
      }
      return {
        user: safeUser(user),
        sessionId: claims.sessionId
      };
    }
  };
}

export const authService = createAuthService();
