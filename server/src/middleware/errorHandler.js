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
      message: statusCode >= 500 ? 'An unexpected error occurred' : error.message,
      details: error.details || []
    }
  });
}
