import { PassThrough } from 'node:stream';
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { createApp } from '../app.js';
import { createLogger } from './logger.js';

describe('HTTP request logging', () => {
  test('logs only a safe route and omits query strings and request secrets', async () => {
    const output = [];
    const destination = new PassThrough();
    destination.on('data', (chunk) => output.push(chunk.toString()));
    const requestLogger = createLogger({ level: 'info', destination });
    const app = createApp({ requestLogger });

    await request(app).get('/api/v1/health?token=query-secret-value');
    await new Promise((resolve) => setImmediate(resolve));

    const serialized = output.join('');
    expect(serialized).toContain('/api/v1/health');
    expect(serialized).not.toContain('query-secret-value');
  });

  test('redacts sensitive values from structured log fields', async () => {
    const output = [];
    const destination = new PassThrough();
    destination.on('data', (chunk) => output.push(chunk.toString()));
    const testLogger = createLogger({ level: 'info', destination });

    testLogger.info({
      req: {
        id: 'request-id',
        method: 'POST',
        route: '/login',
        url: '/login?token=query-secret',
        headers: { cookie: 'cookie-secret' },
        body: { password: 'body-secret' }
      },
      password: 'field-secret',
      err: { message: 'error-secret', stack: 'stack-secret' }
    }, 'test request');
    await new Promise((resolve) => setImmediate(resolve));

    const serialized = output.join('');
    for (const secret of ['query-secret', 'cookie-secret', 'body-secret', 'field-secret', 'error-secret', 'stack-secret']) {
      expect(serialized).not.toContain(secret);
    }
  });
});
