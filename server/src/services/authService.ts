import { createHash, timingSafeEqual } from 'crypto';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';
import { signAdminToken } from '../utils/jwt';

const DEV_FALLBACK = { username: 'admin', password: 'admin123' };

/** Simple in-memory brute-force guard: max failed attempts per client within the window. */
const MAX_FAILED_ATTEMPTS = 10;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; firstAt: number }>();

function assertNotLockedOut(clientKey: string): void {
  const entry = failedAttempts.get(clientKey);
  if (!entry) return;
  if (Date.now() - entry.firstAt > LOCKOUT_WINDOW_MS) {
    failedAttempts.delete(clientKey);
    return;
  }
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    throw new AppError('Too many failed sign-in attempts. Try again in a few minutes.', 429);
  }
}

function recordFailure(clientKey: string): void {
  const entry = failedAttempts.get(clientKey);
  if (!entry || Date.now() - entry.firstAt > LOCKOUT_WINDOW_MS) {
    failedAttempts.set(clientKey, { count: 1, firstAt: Date.now() });
  } else {
    entry.count += 1;
  }
}

let warnedAboutFallback = false;

function getAdminCredentials(): { username: string; password: string } | null {
  if (env.ADMIN_USERNAME && env.ADMIN_PASSWORD) {
    return { username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD };
  }
  if (env.NODE_ENV === 'production') return null;

  if (!warnedAboutFallback) {
    warnedAboutFallback = true;
    logger.warn(
      'ADMIN_USERNAME / ADMIN_PASSWORD are not set – using development credentials (admin / admin123). Set them in server/.env before the event.'
    );
  }
  return DEV_FALLBACK;
}

/** Constant-time string comparison (hashing first equalises lengths). */
function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function loginAdmin(username: string, password: string, clientKey = 'unknown') {
  assertNotLockedOut(clientKey);
  const credentials = getAdminCredentials();
  if (!credentials) {
    throw new AppError(
      'Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD on the server.',
      503
    );
  }

  const userOk = safeEqual(username, credentials.username);
  const passOk = safeEqual(password, credentials.password);
  if (!userOk || !passOk) {
    recordFailure(clientKey);
    logger.warn(`Failed admin login attempt for username "${username}"`);
    throw new AppError('Invalid username or password', 401);
  }
  failedAttempts.delete(clientKey);

  const { token, expiresAt } = signAdminToken(credentials.username, env.JWT_SECRET, env.JWT_EXPIRES_IN);
  logger.info(`Admin "${credentials.username}" signed in`);
  return { token, expiresAt, user: { username: credentials.username, role: 'admin' as const } };
}
