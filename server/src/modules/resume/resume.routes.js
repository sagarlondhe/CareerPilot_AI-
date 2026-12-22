import { Router } from 'express';
import multer from 'multer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { AppError } from '../../middleware/errorHandler.js';
import { env } from '../../config/env.js';
import { createResumeController } from './resume.controller.js';
import { resumeIdSchema, resumeListSchema } from './resume.validation.js';

const tempRoot = path.resolve(env.LOCAL_STORAGE_ROOT, '../.uploads');

await mkdir(tempRoot, { recursive: true, mode: 0o700 });

const upload = multer({
  storage: multer.diskStorage({
    destination: tempRoot,
    filename(_req, file, callback) {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${crypto.randomUUID()}${extension}`);
    }
  }),
  limits: { fileSize: env.MAX_RESUME_UPLOAD_BYTES, files: 1 },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!['.pdf', '.docx'].includes(extension)) {
      callback(new AppError(415, 'UNSUPPORTED_RESUME_TYPE', 'Only PDF and DOCX resume files are supported'));
      return;
    }
    callback(null, true);
  }
});

function validateParams(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Route parameter is invalid', result.error.issues));
      return;
    }
    req.params = result.data;
    next();
  };
}

function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Query parameters are invalid', result.error.issues));
      return;
    }
    req.validatedQuery = result.data;
    next();
  };
}

export function createResumeRouter(authenticationService, service) {
  const router = Router();
  const authenticate = createAuthenticate(authenticationService);
  const controller = createResumeController(service);
  router.use(authenticate);
  router.post('/', requireCsrf, upload.single('resume'), controller.upload);
  router.get('/', validateQuery(resumeListSchema), controller.list);
  router.get('/:id', validateParams(resumeIdSchema), controller.get);
  router.post('/:id/retry', requireCsrf, validateParams(resumeIdSchema), controller.retry);
  router.get('/:id/download', validateParams(resumeIdSchema), controller.download);
  router.delete('/:id', requireCsrf, validateParams(resumeIdSchema), controller.remove);
  return router;
}
