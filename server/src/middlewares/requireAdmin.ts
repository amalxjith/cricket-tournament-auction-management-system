import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { verifyAdminToken, type AdminTokenPayload } from '../utils/jwt';

export interface AdminRequest extends Request {
  admin?: AdminTokenPayload;
}

/**
 * Rejects the request unless it carries a valid, unexpired admin JWT
 * (`Authorization: Bearer <token>`). Attaches the verified claims to `req.admin`.
 */
export function requireAdmin(req: AdminRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Admin authentication required. Please sign in.', 401);
  }

  const claims = verifyAdminToken(token, env.JWT_SECRET);
  if (!claims) {
    throw new AppError('Your admin session is invalid or has expired. Please sign in again.', 401);
  }

  req.admin = claims;
  next();
}
