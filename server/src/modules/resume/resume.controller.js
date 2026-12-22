import { unlink } from 'node:fs/promises';
import { asyncHandler } from '../../shared/asyncHandler.js';
import { logger } from '../../shared/logger.js';
import { resumeService } from './resume.service.js';

export function createResumeController(service = resumeService) {
  return {
    upload: asyncHandler(async (req, res) => {
      try {
        const result = await service.upload(req.auth.user.id, req.file);
        res.status(202).json({
          success: true,
          data: { resume: result.resume, processingQueued: result.processingQueued },
          meta: {}
        });
      } finally {
        if (req.file?.path) {
          await unlink(req.file.path).catch((error) => {
            logger.warn({ errorCode: error?.code }, 'Resume upload temporary file cleanup failed');
          });
        }
      }
    }),
    list: asyncHandler(async (req, res) => {
      const result = await service.list(req.auth.user.id, req.validatedQuery);
      res.json({ success: true, data: { resumes: result.items }, meta: result.meta });
    }),
    get: asyncHandler(async (req, res) => {
      const resume = await service.get(req.auth.user.id, req.params.id);
      res.json({ success: true, data: { resume }, meta: {} });
    }),
    download: asyncHandler(async (req, res) => {
      const file = await service.download(req.auth.user.id, req.params.id);
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(file.buffer);
    }),
    retry: asyncHandler(async (req, res) => {
      const resume = await service.retry(req.auth.user.id, req.params.id);
      res.status(202).json({ success: true, data: { resume }, meta: {} });
    }),
    remove: asyncHandler(async (req, res) => {
      const result = await service.remove(req.auth.user.id, req.params.id);
      res.json({ success: true, data: result, meta: {} });
    })
  };
}
