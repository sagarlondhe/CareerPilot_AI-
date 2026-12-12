import { SignJWT, jwtVerify } from 'jose';
import { env } from '../../config/env.js';

const signingKey = new TextEncoder().encode(env.ACCESS_TOKEN_SECRET);

export function createAccessToken(userId, sessionId) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(env.ACCESS_TOKEN_TTL)
    .sign(signingKey);
}

export async function verifyAccessToken(token) {
  try {
    const { payload } = await jwtVerify(token, signingKey, {
      algorithms: ['HS256'],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    });
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null;
    if (!/^[a-f\d]{24}$/i.test(payload.sub) || !/^[a-f\d]{24}$/i.test(payload.sid)) return null;
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
}
