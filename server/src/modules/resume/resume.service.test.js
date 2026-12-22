import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { createResumeService } from './resume.service.js';
import { AppError } from '../../middleware/errorHandler.js';

describe('resume service ownership boundaries', () => {
  test('returns 404 instead of exposing a resume owned by another user', async () => {
    const repository = {
      findByIdForUser: vi.fn().mockResolvedValue(null)
    };
    const service = createResumeService(repository, {});

    await expect(service.get('owner', '507f1f77bcf86cd799439099'))
      .rejects.toMatchObject(new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found'));
  });

  test('rejects deleting a resume owned by another user', async () => {
    const repository = {
      findByIdForUser: vi.fn().mockResolvedValue(null)
    };
    const service = createResumeService(repository, {});

    await expect(service.remove('intruder', '507f1f77bcf86cd799439099'))
      .rejects.toMatchObject({ statusCode: 404, code: 'RESUME_NOT_FOUND' });
  });

  test('returns paginated owner-scoped results', async () => {
    const repository = {
      list: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0)
    };
    const service = createResumeService(repository, {});

    const result = await service.list('owner', { page: 2, limit: 10 });
    expect(result.items).toEqual([]);
    expect(result.meta).toEqual({ page: 2, limit: 10, total: 0, totalPages: 0 });
    expect(repository.list).toHaveBeenCalledWith('owner', { skip: 10, limit: 10 });
  });

  test('does not expose storage keys in public resume details', async () => {
    const repository = {
      findByIdForUser: vi.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439099',
        storageKey: 'private/path/resume.pdf',
        checksum: 'a'.repeat(64),
        __v: 0,
        originalName: 'resume.pdf'
      })
    };
    const service = createResumeService(repository, {});

    const resume = await service.get('owner', '507f1f77bcf86cd799439099');
    expect(resume.storageKey).toBeUndefined();
    expect(resume.checksum).toBeUndefined();
  });

  test('keeps the upload recoverable when Redis rejects the job', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'careerpilot-resume-test-'));
    const filePath = path.join(directory, 'resume.pdf');
    const contents = Buffer.from('%PDF-1.7');
    await writeFile(filePath, contents);
    const repository = {
      create: vi.fn().mockResolvedValue({ _id: 'resume-id' }),
      deleteByIdForUser: vi.fn().mockResolvedValue({}),
      updateAttempt: vi.fn().mockResolvedValue({}),
      findByIdForUser: vi.fn().mockResolvedValue({
        _id: 'resume-id',
        status: 'pending',
        storageKey: 'private/resume.pdf',
        originalName: 'resume.pdf',
        error: {
          code: 'QUEUE_UNAVAILABLE',
          message: 'Resume is saved and will be processed when the queue is available.',
          retryable: true
        }
      })
    };
    const storage = {
      putObject: vi.fn().mockResolvedValue(undefined),
      deleteObject: vi.fn().mockResolvedValue(undefined)
    };
    const enqueueProcessing = vi.fn().mockRejectedValue(Object.assign(new Error('Redis unavailable'), {
      code: 'ECONNREFUSED'
    }));
    const service = createResumeService(repository, storage, enqueueProcessing);

    try {
      const result = await service.upload('owner-id', {
        path: filePath,
        originalname: 'resume.pdf',
        mimetype: 'application/pdf',
        size: contents.length
      });
      expect(result.processingQueued).toBe(false);
      expect(result.resume.status).toBe('pending');
      expect(result.resume.error.code).toBe('QUEUE_UNAVAILABLE');
      expect(repository.deleteByIdForUser).not.toHaveBeenCalled();
      expect(storage.deleteObject).not.toHaveBeenCalled();
      expect(repository.updateAttempt).toHaveBeenCalledTimes(1);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  test('removes stored files when MongoDB cannot create the resume record', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'careerpilot-resume-test-'));
    const filePath = path.join(directory, 'resume.pdf');
    const contents = Buffer.from('%PDF-1.7');
    await writeFile(filePath, contents);
    const repository = {
      create: vi.fn().mockRejectedValue(new Error('database unavailable'))
    };
    const storage = {
      putObject: vi.fn().mockResolvedValue(undefined),
      deleteObject: vi.fn().mockResolvedValue(undefined)
    };
    const service = createResumeService(repository, storage, vi.fn());

    try {
      await expect(service.upload('owner-id', {
        path: filePath,
        originalname: 'resume.pdf',
        mimetype: 'application/pdf',
        size: contents.length
      })).rejects.toThrow('database unavailable');
      expect(storage.putObject).toHaveBeenCalledTimes(1);
      expect(storage.deleteObject).toHaveBeenCalledTimes(1);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  test('rejects MIME/signature mismatches before storage', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'careerpilot-resume-test-'));
    const filePath = path.join(directory, 'resume.pdf');
    const contents = Buffer.from('%PDF-1.7');
    await writeFile(filePath, contents);
    const storage = { putObject: vi.fn() };
    const service = createResumeService({}, storage, vi.fn());

    try {
      await expect(service.upload('owner-id', {
        path: filePath,
        originalname: 'resume.pdf',
        mimetype: 'text/plain',
        size: contents.length
      })).rejects.toMatchObject({ statusCode: 415, code: 'MIME_SIGNATURE_MISMATCH' });
      expect(storage.putObject).not.toHaveBeenCalled();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  test('leaves a deleting tombstone when storage cleanup fails and permits a later retry', async () => {
    const repository = {
      findByIdForUser: vi.fn().mockResolvedValue({
        _id: 'resume-id',
        storageKey: 'resumes/owner/resume.pdf',
        status: 'pending'
      }),
      updateByIdForUser: vi.fn().mockResolvedValue({ _id: 'resume-id', status: 'deleting' }),
      deleteByIdForUser: vi.fn().mockResolvedValue({})
    };
    const storage = {
      deleteObject: vi.fn()
        .mockRejectedValueOnce(new Error('storage temporarily unavailable'))
        .mockResolvedValueOnce(undefined)
    };
    const service = createResumeService(repository, storage);

    await expect(service.remove('owner', 'resume-id')).rejects.toThrow('storage temporarily unavailable');
    expect(repository.updateByIdForUser).toHaveBeenCalledWith('owner', 'resume-id', {
      $set: { status: 'deleting' }
    });
    expect(repository.deleteByIdForUser).not.toHaveBeenCalled();

    await expect(service.remove('owner', 'resume-id')).resolves.toEqual({ deleted: true });
    expect(repository.deleteByIdForUser).toHaveBeenCalledWith('owner', 'resume-id');
  });
});
