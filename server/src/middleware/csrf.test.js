import { describe, expect, test } from 'vitest';
import { createCsrfToken, isValidCsrfToken } from './csrf.js';

describe('CSRF token', () => {
  test('accepts a signed token and rejects altered or malformed values', () => {
    const token = createCsrfToken();

    expect(isValidCsrfToken(token)).toBe(true);
    expect(isValidCsrfToken(`${token}x`)).toBe(false);
    expect(isValidCsrfToken('invalid')).toBe(false);
  });
});
