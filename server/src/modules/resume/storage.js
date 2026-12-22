import { mkdir, unlink, writeFile, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../../config/env.js';

export function createLocalStorageProvider(root = env.LOCAL_STORAGE_ROOT) {
  async function ensureRoot() {
    await mkdir(root, { recursive: true, mode: 0o700 });
  }

  function resolveKey(storageKey) {
    if (!/^[a-zA-Z0-9/_-]+\.[a-zA-Z0-9]+$/.test(storageKey)) throw new Error('Invalid storage key');
    const resolved = path.resolve(root, storageKey);
    if (!resolved.startsWith(`${path.resolve(root)}${path.sep}`)) throw new Error('Storage key escapes root');
    return resolved;
  }

  return {
    async putObject(storageKey, source) {
      await ensureRoot();
      const destination = resolveKey(storageKey);
      await mkdir(path.dirname(destination), { recursive: true, mode: 0o700 });
      if (typeof source === 'string') await writeFile(destination, source, { mode: 0o600 });
      else await writeFile(destination, source, { mode: 0o600 });
      return storageKey;
    },
    async getObject(storageKey) {
      return readFile(resolveKey(storageKey));
    },
    async deleteObject(storageKey) {
      try {
        await unlink(resolveKey(storageKey));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    },
    async objectExists(storageKey) {
      try {
        await stat(resolveKey(storageKey));
        return true;
      } catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
      }
    }
  };
}

export function generateStorageKey(userId, extension) {
  const date = new Date().toISOString().slice(0, 10);
  return `resumes/${userId}/${date}/${crypto.randomUUID()}.${extension}`;
}
