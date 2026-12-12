import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export const CSRF_COOKIE_NAME = 'cp_csrf';
const csrfTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/);

function sign(nonce) {
  return createHmac('sha256', env.CSRF_SECRET).update(nonce).digest('base64url');
}

export function createCsrfToken() {
  const nonce = randomBytes(32).toString('base64url');
  return `${nonce}.${sign(nonce)}`;
}

export function isValidCsrfToken(token) {
  const parsed = csrfTokenSchema.safeParse(token);
  if (!parsed.success) return false;
  const [nonce, signature] = parsed.data.split('.');
  const expected = Buffer.from(sign(nonce));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function requestOrigin(req) {
  if (req.get('origin')) return req.get('origin');
  const referer = req.get('referer');
  if (!referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

export function requireCsrf(req, _res, next) {
  const origin = requestOrigin(req);
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');
  const originMatches = origin === env.CLIENT_URL;
  const tokensMatch = typeof cookieToken === 'string'
    && typeof headerToken === 'string'
    && cookieToken.length === headerToken.length
    && timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken));

  if (!originMatches || !tokensMatch || !isValidCsrfToken(cookieToken)) {
    next(new AppError(403, 'CSRF_VALIDATION_FAILED', 'Request security validation failed'));
    return;
  }
  next();
}

export function csrfCookieOptions() {
  return {
    domain: env.COOKIE_DOMAIN || undefined,
    httpOnly: false,
    secure: env.COOKIE_SECURE === 'true',
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/v1',
    maxAge: 15 * 60 * 1000
  };
}
