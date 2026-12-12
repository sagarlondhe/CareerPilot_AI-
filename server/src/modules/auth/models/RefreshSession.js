import mongoose from 'mongoose';

const refreshSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  currentRefreshTokenHash: {
    type: String,
    required: true,
    select: false
  },
  rotatedRefreshTokenHashes: {
    type: [String],
    default: [],
    select: false
  },
  expiresAt: {
    type: Date,
    required: true
  },
  revokedAt: {
    type: Date,
    default: null
  },
  lastUsedAt: {
    type: Date,
    default: null
  },
  rotationCount: {
    type: Number,
    default: 0,
    min: 0
  }
}, { timestamps: true });

refreshSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'refresh_session_expiry' });

export const RefreshSession = mongoose.models.RefreshSession
  || mongoose.model('RefreshSession', refreshSessionSchema);
