import { describe, expect, test } from 'vitest';
import { loginSchema, registerSchema } from './auth.schemas.js';

describe('authentication request schemas', () => {
  test('normalizes email and rejects role assignment or unexpected registration fields', () => {
    expect(registerSchema.parse({
      name: 'Candidate',
      email: '  CANDIDATE@example.com ',
      password: 'a long test password'
    }).email).toBe('candidate@example.com');
    expect(registerSchema.safeParse({
      name: 'Candidate',
      email: 'candidate@example.com',
      password: 'a long test password',
      role: 'admin'
    }).success).toBe(false);
  });

  test('rejects privileged or unknown fields and short passwords', () => {
    expect(registerSchema.safeParse({
      name: 'Candidate',
      email: 'candidate@example.com',
      password: 'short',
      role: 'admin'
    }).success).toBe(false);
    expect(registerSchema.safeParse({
      name: 'Candidate',
      email: 'candidate@example.com',
      password: 'long-enough-password',
      isActive: false
    }).success).toBe(false);
  });

  test('rejects malformed login input', () => {
    expect(loginSchema.safeParse({ email: 'not-an-email', password: '' }).success).toBe(false);
  });
});
