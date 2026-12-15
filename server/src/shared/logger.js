import pino from 'pino';
import { env } from '../config/env.js';

const redact = {
  paths: [
    'req.headers',
    'req.body',
    'req.query',
    'req.url',
    'password',
    'passwordHash',
    'refreshToken',
    'accessToken',
    'authorization',
    'cookie',
    'err.message',
    'err.stack'
  ],
  censor: '[REDACTED]'
};

export function createLogger({ level, destination } = {}) {
  const options = {
    level: level || (env.NODE_ENV === 'test' ? 'silent' : env.NODE_ENV === 'production' ? 'info' : 'debug'),
    redact
  };
  return destination ? pino(options, destination) : pino(options);
}

export const logger = createLogger();
