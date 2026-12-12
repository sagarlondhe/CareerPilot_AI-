import { describe, expect, test } from 'vitest';
import { hashPassword, verifyPassword } from './password.js';

describe('password utilities', () => {
  test('stores an Argon2id hash and verifies only the matching password', async () => {
    const hash = await hashPassword('correct horse battery staple');

    expect(hash).not.toContain('correct horse battery staple');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(verifyPassword('correct horse battery staple', hash)).resolves.toBe(true);
    await expect(verifyPassword('incorrect password', hash)).resolves.toBe(false);
  });
});
