import { env } from '../../config/env.js';
import {
  CSRF_COOKIE_NAME,
  createCsrfToken,
  csrfCookieOptions,
  isValidCsrfToken
} from '../../middleware/csrf.js';
import { asyncHandler } from '../../shared/asyncHandler.js';
import { authService } from './auth.service.js';

export function createAuthController(service = authService) {
  const cookieBase = {
    domain: env.COOKIE_DOMAIN || undefined,
    secure: env.COOKIE_SECURE === 'true',
    sameSite: env.COOKIE_SAME_SITE
  };
  const accessCookieOptions = {
    ...cookieBase,
    httpOnly: true,
    path: '/api/v1',
    maxAge: accessTokenMaxAge()
  };
  const refreshCookieOptions = (expiresAt) => ({
    ...cookieBase,
    httpOnly: true,
    path: '/api/v1/auth',
    maxAge: Math.max(0, expiresAt.getTime() - Date.now())
  });

  function setAuthCookies(res, session) {
    res.cookie('cp_access', session.accessToken, accessCookieOptions);
    res.cookie('cp_refresh', session.refreshToken, refreshCookieOptions(session.refreshExpiresAt));
  }

  function clearAuthCookies(res) {
    res.clearCookie('cp_access', { ...cookieBase, httpOnly: true, path: '/api/v1' });
    res.clearCookie('cp_refresh', { ...cookieBase, httpOnly: true, path: '/api/v1/auth' });
  }

  return {
    csrf(_req, res) {
      const currentToken = _req.cookies?.[CSRF_COOKIE_NAME];
      const csrfToken = isValidCsrfToken(currentToken) ? currentToken : createCsrfToken();
      res.cookie(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions());
      res.json({ success: true, data: { csrfToken }, meta: {} });
    },

    register: asyncHandler(async (req, res) => {
      const result = await service.register(req.validatedBody);
      res.status(201).json({ success: true, data: result, meta: {} });
    }),

    login: asyncHandler(async (req, res) => {
      const result = await service.login(req.validatedBody);
      setAuthCookies(res, result);
      res.json({
        success: true,
        data: { user: result.user },
        meta: {}
      });
    }),

    refresh: asyncHandler(async (req, res) => {
      const result = await service.refresh(req.cookies?.cp_refresh);
      setAuthCookies(res, result);
      res.json({
        success: true,
        data: { user: result.user },
        meta: {}
      });
    }),

    logout: asyncHandler(async (req, res) => {
      try {
        await service.logout(req.cookies?.cp_refresh, req.cookies?.cp_access);
      } finally {
        clearAuthCookies(res);
      }
      res.json({ success: true, data: { loggedOut: true }, meta: {} });
    }),

    logoutAll: asyncHandler(async (req, res) => {
      try {
        await service.logoutAll(req.auth.user.id);
      } finally {
        clearAuthCookies(res);
      }
      res.json({ success: true, data: { loggedOut: true }, meta: {} });
    }),

    me(req, res) {
      res.json({ success: true, data: { user: req.auth.user }, meta: {} });
    }
  };
}

function accessTokenMaxAge() {
  const [, amount, unit] = env.ACCESS_TOKEN_TTL.match(/^(\d+)([smhd])$/);
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return Number(amount) * multipliers[unit];
}
