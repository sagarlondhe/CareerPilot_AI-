import { describe, expect, test } from 'vitest';
import { envSchema } from './env.js';

const testSecrets = {
  ACCESS_TOKEN_SECRET: 'test-access-token-key-for-local-test-execution-7a8b9c',
  REFRESH_TOKEN_SECRET: 'test-refresh-token-key-for-local-test-execution-8b9c0d',
  CSRF_SECRET: 'test-csrf-token-key-for-local-test-execution-9c0d1e'
};

describe('environment configuration', () => {
  test('requires secure production cookies, HTTPS origin and non-development secrets', () => {
    const result = envSchema.safeParse({
      ...testSecrets,
      NODE_ENV: 'production',
      CLIENT_URL: 'https://careerpilot.example',
      COOKIE_SECURE: 'true',
      ACCESS_TOKEN_SECRET: 'dev-only-access-placeholder-7vQ3mP8xN2kL5rT9bF4cH1wD6sJ0aE3u',
      REFRESH_TOKEN_SECRET: 'independent-secret-value-long-enough-for-production',
      CSRF_SECRET: 'another-independent-secret-long-enough-for-production'
    });

    expect(result.success).toBe(false);
    expect(result.error.issues.some((issue) => issue.path[0] === 'ACCESS_TOKEN_SECRET')).toBe(true);
  });

  test('requires Secure cookies for SameSite=None', () => {
    const result = envSchema.safeParse({
      NODE_ENV: 'development',
      COOKIE_SAME_SITE: 'none',
      COOKIE_SECURE: 'false'
    });

    expect(result.success).toBe(false);
    expect(result.error.issues.some((issue) => issue.path[0] === 'COOKIE_SECURE')).toBe(true);
  });

  test('rejects placeholder secrets in staging and test environments', () => {
    for (const NODE_ENV of ['staging', 'test']) {
      const result = envSchema.safeParse({
        ...testSecrets,
        NODE_ENV,
        ACCESS_TOKEN_SECRET: 'dev-only-access-placeholder-7vQ3mP8xN2kL5rT9bF4cH1wD6sJ0aE3u'
      });

      expect(result.success).toBe(false);
      expect(result.error.issues.some((issue) => issue.path[0] === 'ACCESS_TOKEN_SECRET')).toBe(true);
    }
  });

  test('requires explicit non-placeholder secrets outside development', () => {
    const result = envSchema.safeParse({ NODE_ENV: 'staging' });

    expect(result.success).toBe(false);
    expect(result.error.issues.filter((issue) => (
      ['ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET', 'CSRF_SECRET'].includes(issue.path[0])
    ))).toHaveLength(3);
  });

  test('requires distinct secrets outside development', () => {
    const result = envSchema.safeParse({
      ...testSecrets,
      NODE_ENV: 'staging',
      REFRESH_TOKEN_SECRET: testSecrets.ACCESS_TOKEN_SECRET
    });

    expect(result.success).toBe(false);
    expect(result.error.issues.some((issue) => issue.path[0] === 'REFRESH_TOKEN_SECRET')).toBe(true);
  });

  test('accepts the existing openai provider alias and normalizes it', () => {
    const result = envSchema.safeParse({ AI_PROVIDER: 'openai' });

    expect(result.success).toBe(true);
    expect(result.data.AI_PROVIDER).toBe('openai-compatible');
  });
});
