import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';

/**
 * Restrict route access to authenticated users with ADMIN role.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'ADMIN') {
    next(new AppError('Admin access required', 403));
    return;
  }
  next();
}
