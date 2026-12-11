import { Request, Response, NextFunction } from 'express';
import { AppError } from './error.middleware';

export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    if (req.user.roleCode === 'SUPER_ADMIN') {
      next();
      return;
    }

    const hasAll = requiredPermissions.every((perm) =>
      req.user!.permissions.includes(perm)
    );

    if (!hasAll) {
      next(
        new AppError(
          `Access denied for role ${req.user.roleName}. Missing permission: ${requiredPermissions.join(', ')}`,
          403
        )
      );
      return;
    }

    next();
  };
}

export function requireRoles(...allowedRoleCodes: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    if (!allowedRoleCodes.includes(req.user.roleCode)) {
      next(
        new AppError(
          `Role ${req.user.roleName} is not authorized to perform this action.`,
          403
        )
      );
      return;
    }

    next();
  };
}
