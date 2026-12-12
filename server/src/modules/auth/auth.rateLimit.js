import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { env } from '../../config/env.js';
import { redisClient } from '../../shared/redis.js';

function limitHandler(_req, res) {
  res.status(429).json({
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again later.',
      details: []
    }
  });
}

function createStore(prefix) {
  if (env.NODE_ENV !== 'production') return undefined;
  return new RedisStore({
    prefix: `careerpilot:${prefix}:`,
    sendCommand: (...args) => redisClient.call(...args)
  });
}

function createLimiter(prefix, limit) {
  return rateLimit({
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    store: createStore(prefix),
    handler: limitHandler
  });
}

export function createAuthRateLimits() {
  return {
    register: createLimiter('auth-register', env.AUTH_REGISTER_LIMIT),
    login: createLimiter('auth-login', env.AUTH_LOGIN_LIMIT),
    refresh: createLimiter('auth-refresh', env.AUTH_REFRESH_LIMIT)
  };
}
