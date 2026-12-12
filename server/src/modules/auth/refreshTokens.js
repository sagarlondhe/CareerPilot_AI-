import { createHmac, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { env } from '../../config/env.js';

const refreshCredentialSchema = z.string().regex(/^[a-f\d]{24}\.[A-Za-z0-9_-]{43}$/);

export function createRefreshCredential(sessionId) {
  const secret = randomBytes(32).toString('base64url');
  return {
    credential: `${sessionId}.${secret}`,
    secretHash: hashRefreshSecret(secret)
  };
}

export function hashRefreshSecret(secret) {
  return createHmac('sha256', env.REFRESH_TOKEN_SECRET).update(secret).digest('hex');
}

export function parseRefreshCredential(credential) {
  const parsed = refreshCredentialSchema.safeParse(credential);
  if (!parsed.success) return null;
  const [sessionId, secret] = parsed.data.split('.');
  return { sessionId, secret };
}
