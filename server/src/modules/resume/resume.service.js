import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logger } from '../../shared/logger.js';
import { resumeRepository } from './resume.repository.js';
import { createLocalStorageProvider, generateStorageKey } from './storage.js';
import { enqueueResumeProcessing } from './resume.queue.js';

const storage = createLocalStorageProvider();
const queueUnavailableMessage = 'Resume is saved and will be processed when the queue is available.';

function safeName(name) {
  return String(name || 'resume')
    .replace(/[\r\n"]/g, '')
    .replace(/[^a-zA-Z0-9_. -]/g, '_')
    .slice(0, 180);
}

function validateUpload(file) {
  if (!file) throw new AppError(400, 'RESUME_FILE_REQUIRED', 'A PDF or DOCX resume is required');
  if (file.size < 1) throw new AppError(400, 'EMPTY_RESUME_FILE', 'The resume file is empty');
  if (file.size > env.MAX_RESUME_UPLOAD_BYTES) throw new AppError(413, 'RESUME_TOO_LARGE', 'The resume exceeds the upload size limit');

  const extension = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (!['pdf', 'docx'].includes(extension)) {
    throw new AppError(415, 'UNSUPPORTED_RESUME_TYPE', 'Only PDF and DOCX resume files are supported');
  }
  return extension;
}

async function validateDocument(file, extension) {
  const buffer = await readFile(file.path);
  if (extension === 'pdf') {
    if (!buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
      throw new AppError(415, 'INVALID_RESUME_SIGNATURE', 'The PDF signature is invalid');
    }
    if (file.mimetype !== 'application/pdf') {
      throw new AppError(415, 'MIME_SIGNATURE_MISMATCH', 'The declared file type does not match the PDF signature');
    }
  } else {
    if (file.mimetype !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      throw new AppError(415, 'MIME_SIGNATURE_MISMATCH', 'The declared file type does not match the DOCX signature');
    }
    if (!buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
      throw new AppError(415, 'INVALID_RESUME_SIGNATURE', 'The DOCX archive signature is invalid');
    }
    try {
      const zip = new AdmZip(buffer);
      const entries = new Set(zip.getEntries().map((entry) => entry.entryName));
      if (!entries.has('[Content_Types].xml') || !entries.has('word/document.xml')) {
        throw new Error('missing required DOCX parts');
      }
    } catch {
      throw new AppError(422, 'MALFORMED_RESUME_DOCUMENT', 'The DOCX document is malformed or password-protected');
    }
  }
  return buffer;
}

function publicResume(resume) {
  if (!resume) return null;
  const plain = typeof resume.toObject === 'function' ? resume.toObject() : resume;
  const body = { ...plain };
  delete body.storageKey;
  delete body.checksum;
  delete body.storageProvider;
  delete body.processingAttemptId;
  delete body.__v;
  return body;
}

export function createResumeService(
  repository = resumeRepository,
  storageProvider = storage,
  enqueueProcessing = enqueueResumeProcessing
) {
  return {
    async upload(userId, file) {
      const extension = validateUpload(file);
      const buffer = await validateDocument(file, extension);
      const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
      const verifiedMimeType = extension === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const storageKey = generateStorageKey(userId, extension);
      let resume;
      let processingQueued = true;
      try {
        await storageProvider.putObject(storageKey, buffer);
        const attemptId = crypto.randomUUID();
        resume = await repository.create({
          userId,
          originalName: safeName(file.originalname),
          storageKey,
          storageProvider: env.STORAGE_PROVIDER,
          extension,
          verifiedMimeType,
          size: buffer.length,
          checksum,
          status: 'pending',
          extractionStatus: 'pending',
          parsingStatus: env.AI_PROVIDER === 'disabled' ? 'unavailable' : 'pending',
          processingAttemptId: attemptId,
          processingVersion: 1
        });
        try {
          await enqueueProcessing({
            type: 'resume.process',
            resumeId: String(resume._id),
            userId: String(userId),
            processingAttemptId: attemptId,
            processingVersion: 1
          });
        } catch (error) {
          logger.warn({ errorCode: error?.code }, 'Resume processing job could not be enqueued');
          processingQueued = false;
          const stillPending = await repository.updateAttempt(String(resume._id), attemptId, {
            $set: {
              status: 'pending',
              extractionStatus: 'pending',
              error: {
                code: 'QUEUE_UNAVAILABLE',
                message: queueUnavailableMessage,
                retryable: true
              }
            }
          }, ['pending', 'uploaded']);
          if (!stillPending) {
            const latest = await repository.findByIdForUser(userId, String(resume._id));
            if (!latest) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
            processingQueued = !['pending', 'uploaded'].includes(latest.status);
          }
        }
      } catch (error) {
        const cleanupErrors = [];
        if (resume) {
          try {
            await repository.deleteByIdForUser(userId, String(resume._id));
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError);
          }
        }
        try {
          await storageProvider.deleteObject(storageKey);
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError);
        }
        if (cleanupErrors.length) {
          logger.error({
            errorCodes: cleanupErrors.map((cleanupError) => cleanupError?.code || 'CLEANUP_FAILED')
          }, 'Resume upload cleanup failed');
        }
        throw error;
      }
      return {
        resume: publicResume(await repository.findByIdForUser(userId, String(resume._id))),
        processingQueued
      };
    },

    async list(userId, query) {
      const page = query.page || 1;
      const limit = query.limit || 20;
      const [items, total] = await Promise.all([
        repository.list(userId, { skip: (page - 1) * limit, limit }),
        repository.count(userId)
      ]);
      return { items: items.map(publicResume), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    },

    async get(userId, resumeId) {
      const resume = await repository.findByIdForUser(userId, resumeId);
      if (!resume) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
      return publicResume(resume);
    },

    async download(userId, resumeId) {
      const resume = await repository.findByIdForUser(userId, resumeId);
      if (!resume) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
      const buffer = await storageProvider.getObject(resume.storageKey);
      return { buffer, mimeType: resume.verifiedMimeType, filename: safeName(resume.originalName) };
    },

    async retry(userId, resumeId) {
      const resume = await repository.findByIdForUser(userId, resumeId);
      if (!resume) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
      if (resume.status === 'processing') return publicResume(resume);
      if (resume.status === 'pending') return publicResume(resume);
      if (resume.status === 'uploaded') return publicResume(resume);
      if (resume.status === 'completed') throw new AppError(409, 'RESUME_ALREADY_PROCESSED', 'The resume processing is already complete');
      if (resume.status === 'deleting') throw new AppError(409, 'RESUME_DELETION_IN_PROGRESS', 'The resume is being deleted');

      const attemptId = crypto.randomUUID();
      const processingVersion = resume.processingVersion + 1;
      const updated = await repository.updateByIdForUser(userId, resumeId, {
        $set: {
          status: 'pending',
          extractionStatus: 'pending',
          parsingStatus: env.AI_PROVIDER === 'disabled' ? 'unavailable' : 'pending',
          processingAttemptId: attemptId,
          processingVersion
        },
        $unset: { error: 1 },
        $inc: { retryCount: 1 }
      });
      if (!updated) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
      try {
        await enqueueProcessing({
          type: 'resume.process',
          resumeId,
          userId: String(userId),
          processingAttemptId: attemptId,
          processingVersion
        });
      } catch (error) {
        logger.warn({ errorCode: error?.code }, 'Resume retry could not be enqueued; it remains pending');
        const stillPending = await repository.updateAttempt(resumeId, attemptId, {
          $set: {
            status: 'pending',
            error: {
              code: 'QUEUE_UNAVAILABLE',
              message: queueUnavailableMessage,
              retryable: true
            }
          }
        }, ['pending', 'uploaded']);
        if (stillPending) return publicResume(stillPending);
        const latest = await repository.findByIdForUser(userId, resumeId);
        if (!latest) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
        return publicResume(latest);
      }
      return publicResume(updated);
    },

    async remove(userId, resumeId) {
      const resume = await repository.findByIdForUser(userId, resumeId);
      if (!resume) throw new AppError(404, 'RESUME_NOT_FOUND', 'Resume not found');
      await repository.updateByIdForUser(userId, resumeId, {
        $set: { status: 'deleting' }
      });
      await storageProvider.deleteObject(resume.storageKey);
      await repository.deleteByIdForUser(userId, resumeId);
      return { deleted: true };
    }
  };
}

export const resumeService = createResumeService();
