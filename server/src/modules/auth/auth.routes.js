import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { asyncHandler } from '../../shared/asyncHandler.js';
import { createAuthController } from './auth.controller.js';
import { createAuthRateLimits } from './auth.rateLimit.js';
import { emptyBodySchema, loginSchema, registerSchema } from './auth.schemas.js';
import { validateBody } from './validateRequest.js';

export function createAuthRouter(service) {
  const router = Router();
  const controller = createAuthController(service);
  const authenticate = createAuthenticate(service);
  const rateLimits = createAuthRateLimits();

  router.get('/csrf', asyncHandler(controller.csrf));
  router.post('/register', rateLimits.register, requireCsrf, validateBody(registerSchema), controller.register);
  router.post('/login', rateLimits.login, requireCsrf, validateBody(loginSchema), controller.login);
  router.post('/refresh', rateLimits.refresh, requireCsrf, validateBody(emptyBodySchema), controller.refresh);
  router.post('/logout', requireCsrf, validateBody(emptyBodySchema), controller.logout);
  router.post('/logout-all', authenticate, requireCsrf, validateBody(emptyBodySchema), controller.logoutAll);
  router.get('/me', authenticate, controller.me);
  return router;
}
