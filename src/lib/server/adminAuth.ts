import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError, rateLimit } from './http';

export const ADMIN_COOKIE_NAME = 'funshot_admin_session';
export const ADMIN_SESSION_TTL_SEC = 60 * 60 * 12; // 12 hours

function sha256Buf(v: string): Buffer {
  return createHash('sha256').update(v, 'utf8').digest();
}

/** Constant-time comparison via SHA-256 digest so string length differences never leak timing. */
export function safeStringEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256Buf(a), sha256Buf(b));
}

export function getAdminAccessKey(): string | null {
  const raw = process.env.ADMIN_ACCESS_KEY?.trim();
  return raw && raw.length >= 8 ? raw : null;
}

export function isAdminConfigured(): boolean {
  return getAdminAccessKey() !== null;
}

function getSessionSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const key = getAdminAccessKey();
  if (!key) return null;
  return createHash('sha256').update(`funshot-admin-session:${key}`).digest('hex');
}

/** Checks the stealth entry gate key (`?key=...`). Always false if ADMIN_ACCESS_KEY is not configured. */
export function verifyGateKey(candidate: string | null | undefined): boolean {
  const expected = getAdminAccessKey();
  if (!expected || !candidate || candidate.length > 256) return false;
  return safeStringEqual(candidate.trim(), expected);
}

/**
 * Verifies the admin login secret.
 * - If `ADMIN_PASSWORD_HASH` is set: supports `scrypt:<saltHex>:<hashHex>` or 64-char SHA-256 hex digest.
 * - Otherwise: verifies against `ADMIN_ACCESS_KEY`.
 */
export function verifyAdminCredential(secret: string | null | undefined): boolean {
  if (!secret || secret.length > 256) return false;
  const pwHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (pwHash) {
    if (pwHash.startsWith('scrypt:')) {
      const parts = pwHash.split(':');
      if (parts.length !== 3) return false;
      const salt = Buffer.from(parts[1], 'hex');
      const expected = Buffer.from(parts[2], 'hex');
      if (!salt.length || !expected.length) return false;
      const derived = scryptSync(secret, salt, expected.length);
      return derived.length === expected.length && timingSafeEqual(derived, expected);
    }
    const digest = createHash('sha256').update(secret, 'utf8').digest('hex');
    return safeStringEqual(digest.toLowerCase(), pwHash.toLowerCase());
  }
  return verifyGateKey(secret);
}

interface AdminSessionPayload {
  v: 1;
  iat: number;
  exp: number;
  jti: string;
}

export function mintAdminSessionToken(): string {
  const secret = getSessionSecret();
  if (!secret) throw new ApiError(500, 'Admin authentication is not configured.');
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    v: 1,
    iat: now,
    exp: now + ADMIN_SESSION_TTL_SEC,
    jti: randomBytes(12).toString('hex'),
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAdminSessionToken(token: string | null | undefined): boolean {
  if (!token || token.length > 512) return false;
  const secret = getSessionSecret();
  if (!secret) return false;
  const dot = token.indexOf('.');
  if (dot <= 0 || dot === token.length - 1) return false;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = createHmac('sha256', secret).update(body).digest('base64url');
  if (!safeStringEqual(sig, expectedSig)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<AdminSessionPayload>;
    const now = Math.floor(Date.now() / 1000);
    return parsed.v === 1 && typeof parsed.exp === 'number' && parsed.exp > now;
  } catch {
    return false;
  }
}

/** Server Component helper to check if the current request holds a valid signed admin session cookie. */
export async function hasValidAdminSession(): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Route Handler guard for all `/api/admin/**` endpoints.
 * Returns 404 on unauthorized requests so probes cannot confirm the admin API surface exists.
 */
export function requireAdmin(req: NextRequest): void {
  if (!isAdminConfigured()) {
    throw new ApiError(404, 'Not found');
  }
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    throw new ApiError(404, 'Not found');
  }
}

/** Strict brute-force limiter for admin login attempts (max 5 attempts per 15 minutes per IP in prod). */
export function rateLimitAdminLogin(req: NextRequest): void {
  rateLimit(req, 'admin-login', 5, 15 * 60 * 1000);
}

export function attachAdminSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_SESSION_TTL_SEC,
  });
  return res;
}

export function clearAdminSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return res;
}
