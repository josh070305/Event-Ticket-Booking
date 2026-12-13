import { Request, Response, NextFunction } from 'express';

export interface AuthUser {
  id: number;
  email: string;
  role: 'USER' | 'ADMIN';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function authenticate(_req: Request, _res: Response, next: NextFunction): void {
  next();
}
