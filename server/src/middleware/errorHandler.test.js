import { describe, expect, test, vi } from 'vitest';
import { AppError, errorHandler } from './errorHandler.js';

describe('errorHandler', () => {
  test('returns a safe AppError message for temporary service failures', () => {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };

    errorHandler(
      new AppError(503, 'RESUME_QUEUE_UNAVAILABLE', 'Resume processing is temporarily unavailable. Please try again later.'),
      { id: 'request-id' },
      response,
      vi.fn()
    );

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'RESUME_QUEUE_UNAVAILABLE',
        message: 'Resume processing is temporarily unavailable. Please try again later.',
        details: []
      }
    });
  });
});
