import { describe, expect, test } from 'vitest';
import { createAccessToken, verifyAccessToken } from './accessTokens.js';

const userId = '507f1f77bcf86cd799439011';
const sessionId = '507f1f77bcf86cd799439012';

describe('access tokens', () => {
  test('signs and verifies the expected identity claims', async () => {
    const token = await createAccessToken(userId, sessionId);

    await expect(verifyAccessToken(token)).resolves.toEqual({ userId, sessionId });
    await expect(verifyAccessToken(`${token}x`)).resolves.toBeNull();
  });

  test('rejects malformed, expired, wrong-audience and wrong-algorithm tokens', async () => {
    await expect(verifyAccessToken('not-a-jwt')).resolves.toBeNull();

    const { SignJWT } = await import('jose');
    const { env } = await import('../../config/env.js');
    const key = new TextEncoder().encode(env.ACCESS_TOKEN_SECRET);
    const sign = (algorithm, audience, expiration) => new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: algorithm })
      .setSubject(userId)
      .setIssuer(env.JWT_ISSUER)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime(expiration)
      .sign(key);

    await expect(verifyAccessToken(await sign('HS256', 'other-client', '10m'))).resolves.toBeNull();
    await expect(verifyAccessToken(await sign('HS384', env.JWT_AUDIENCE, '10m'))).resolves.toBeNull();
    await expect(verifyAccessToken(await sign('HS256', env.JWT_AUDIENCE, Math.floor(Date.now() / 1000) - 1))).resolves.toBeNull();
  });
});
