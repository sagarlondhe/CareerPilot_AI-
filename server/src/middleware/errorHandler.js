import { logger } from '../shared/logger.js';

export class AppError extends Error {
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Resource not found', details: [] }
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({
      success: false,
      error: { code: 'RESUME_TOO_LARGE', message: 'The resume exceeds the upload size limit', details: [] }
    });
    return;
  }
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    logger.error({
      requestId: req.id,
      errorName: error.name,
      errorCode: error.code,
      statusCode
    }, 'Unhandled API error');
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: error instanceof AppError || statusCode < 500
        ? error.message
        : 'An unexpected error occurred',
      details: error.details || []
    }
  });
}
