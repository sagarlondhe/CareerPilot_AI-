import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { createLocalStorageProvider, generateStorageKey } from './storage.js';

describe('private resume storage', () => {
  test('stores and deletes generated keys without exposing filesystem traversal', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'careerpilot-private-storage-'));
    const storage = createLocalStorageProvider(root);
    const key = generateStorageKey('507f1f77bcf86cd799439011', 'pdf');

    try {
      await storage.putObject(key, Buffer.from('synthetic file'));
      expect(await storage.objectExists(key)).toBe(true);
      await expect(storage.getObject('../outside.pdf')).rejects.toThrow('Invalid storage key');
      await storage.deleteObject(key);
      expect(await storage.objectExists(key)).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
