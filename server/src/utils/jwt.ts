import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Minimal, dependency-free HS256 JSON Web Token helpers (RFC 7519 subset).
 * Only HS256 is accepted on verify, preventing "alg: none" / algorithm confusion attacks.
 */

export interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
}

const base64url = (input: Buffer | string): string =>
  Buffer.from(input).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

const fromBase64url = (input: string): Buffer =>
  Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

/** Parses durations such as "3600", "45m", "12h", "7d" into seconds. */
export function parseDurationSeconds(value: string, fallbackSeconds = 7 * 24 * 3600): number {
  const match = /^(\d+)\s*([smhd])?$/i.exec(value.trim());
  if (!match) return fallbackSeconds;
  const amount = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const multiplier = unit === 'd' ? 86_400 : unit === 'h' ? 3_600 : unit === 'm' ? 60 : 1;
  return amount * multiplier;
}

function signSegment(data: string, secret: string): string {
  return base64url(createHmac('sha256', secret).update(data).digest());
}

export function signAdminToken(subject: string, secret: string, expiresIn: string): {
  token: string;
  expiresAt: string;
} {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + parseDurationSeconds(expiresIn);
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(JSON.stringify({ sub: subject, role: 'admin', iat, exp }));
  const signature = signSegment(`${header}.${payload}`, secret);
  return { token: `${header}.${payload}.${signature}`, expiresAt: new Date(exp * 1000).toISOString() };
}

/** Returns the verified payload, or null when the token is malformed, tampered or expired. */
export function verifyAdminToken(token: string, secret: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;

  try {
    const decodedHeader = JSON.parse(fromBase64url(header).toString('utf8')) as { alg?: string };
    if (decodedHeader.alg !== 'HS256') return null;

    const expected = Buffer.from(signSegment(`${header}.${payload}`, secret));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

    const claims = JSON.parse(fromBase64url(payload).toString('utf8')) as Partial<AdminTokenPayload>;
    if (claims.role !== 'admin' || typeof claims.sub !== 'string') return null;
    if (typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) return null;
    return claims as AdminTokenPayload;
  } catch {
    return null;
  }
}
