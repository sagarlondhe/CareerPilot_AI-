import { User } from './models/User.js';
import { RefreshSession } from './models/RefreshSession.js';
import { env } from '../../config/env.js';

export const authRepository = {
  createUser(fields) {
    return User.create(fields);
  },

  findUserByEmail(email) {
    return User.findOne({ email }).select('+passwordHash').exec();
  },

  findUserById(userId) {
    return User.findById(userId).exec();
  },

  createSession(fields) {
    return RefreshSession.create(fields);
  },

  findActiveSession(sessionId, userId, now) {
    return RefreshSession.findOne({
      _id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: { $gt: now }
    }).exec();
  },

  async rotateSession(sessionId, currentHash, nextHash, now) {
    const session = await RefreshSession.findOneAndUpdate({
      _id: sessionId,
      currentRefreshTokenHash: currentHash,
      revokedAt: null,
      expiresAt: { $gt: now },
      rotationCount: { $lt: env.MAX_REFRESH_ROTATIONS }
    }, {
      $set: { currentRefreshTokenHash: nextHash, lastUsedAt: now },
      $addToSet: { rotatedRefreshTokenHashes: currentHash },
      $inc: { rotationCount: 1 }
    }, { returnDocument: 'after' }).select('+currentRefreshTokenHash +rotatedRefreshTokenHashes').exec();

    if (session) return { session, reused: false };

    const existing = await RefreshSession.findById(sessionId)
      .select('+currentRefreshTokenHash +rotatedRefreshTokenHashes')
      .exec();
    if (!existing || existing.revokedAt || existing.expiresAt <= now) return null;

    if (existing.currentRefreshTokenHash === currentHash
      && existing.rotationCount >= env.MAX_REFRESH_ROTATIONS) {
      await RefreshSession.updateOne(
        { _id: sessionId, revokedAt: null },
        { $set: { revokedAt: now } }
      ).exec();
      return null;
    }

    if (existing.rotatedRefreshTokenHashes.includes(currentHash)) {
      await RefreshSession.updateOne(
        { _id: sessionId, revokedAt: null },
        { $set: { revokedAt: now } }
      ).exec();
      return { session: null, reused: true };
    }
    return null;
  },

  async revokeSessionWithCredential(sessionId, tokenHash, now) {
    const session = await RefreshSession.findById(sessionId)
      .select('+currentRefreshTokenHash +rotatedRefreshTokenHashes')
      .exec();
    if (!session || session.revokedAt) return;
    const matchesKnownCredential = session.currentRefreshTokenHash === tokenHash
      || session.rotatedRefreshTokenHashes.includes(tokenHash);
    if (matchesKnownCredential) {
      await RefreshSession.updateOne(
        { _id: sessionId, revokedAt: null },
        { $set: { revokedAt: now } }
      ).exec();
    }
  },

  revokeAllUserSessions(userId, now) {
    return RefreshSession.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: now } }
    ).exec();
  },

  revokeSession(sessionId, now) {
    return RefreshSession.updateOne(
      { _id: sessionId, revokedAt: null },
      { $set: { revokedAt: now } }
    ).exec();
  }
};
