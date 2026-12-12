import { describe, expect, test } from 'vitest';
import { envSchema } from './env.js';

describe('environment configuration', () => {
  test('requires secure production cookies, HTTPS origin and non-development secrets', () => {
    const result = envSchema.safeParse({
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
      COOKIE_SAME_SITE: 'none',
      COOKIE_SECURE: 'false'
    });

    expect(result.success).toBe(false);
    expect(result.error.issues.some((issue) => issue.path[0] === 'COOKIE_SECURE')).toBe(true);
  });
});
