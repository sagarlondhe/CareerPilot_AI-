import { authService } from '../modules/auth/auth.service.js';
import { asyncHandler } from '../shared/asyncHandler.js';
import { AppError } from './errorHandler.js';

export function createAuthenticate(service = authService) {
  return asyncHandler(async (req, _res, next) => {
    const accessToken = req.cookies?.cp_access;
    const authenticated = await service.authenticate(accessToken);
    req.auth = authenticated;
    next();
  });
}

export const authenticate = createAuthenticate();

export function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.auth || !roles.includes(req.auth.user.role)) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}

export function requirePermissions(...permissions) {
  return (req, _res, next) => {
    const granted = req.auth?.permissions || [];
    if (!req.auth || !permissions.every((permission) => granted.includes(permission))) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}
