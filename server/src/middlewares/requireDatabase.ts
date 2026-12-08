import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../utils/AppError';

/** Fails fast with 503 instead of letting Mongoose buffer queries until timeout. */
export function requireDatabase(_req: Request, _res: Response, next: NextFunction): void {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(
      'Database is not connected. Start MongoDB with "docker compose up -d" and restart the server.',
      503
    );
  }
  next();
}
