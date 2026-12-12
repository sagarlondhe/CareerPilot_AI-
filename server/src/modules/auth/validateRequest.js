import { AppError } from '../../middleware/errorHandler.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new AppError(
        400,
        'VALIDATION_ERROR',
        'Request body is invalid',
        result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          code: issue.code,
          message: issue.message
        }))
      ));
      return;
    }
    req.validatedBody = result.data;
    next();
  };
}
