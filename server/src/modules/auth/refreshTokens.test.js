import { describe, expect, test } from 'vitest';
import { createRefreshCredential, hashRefreshSecret, parseRefreshCredential } from './refreshTokens.js';

describe('refresh token utilities', () => {
  test('generates opaque credentials and parses only the expected format', () => {
    const sessionId = '507f1f77bcf86cd799439011';
    const generated = createRefreshCredential(sessionId);
    const parsed = parseRefreshCredential(generated.credential);

    expect(parsed.sessionId).toBe(sessionId);
    expect(parsed.secret).toHaveLength(43);
    expect(generated.secretHash).not.toBe(parsed.secret);
    expect(generated.secretHash).toBe(hashRefreshSecret(parsed.secret));
    expect(parseRefreshCredential('malformed')).toBeNull();
    expect(parseRefreshCredential(`${sessionId}.short`)).toBeNull();
  });
});
