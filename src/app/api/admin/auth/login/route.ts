import { NextRequest, NextResponse } from 'next/server';
import { ApiError, readJson, route } from '@/lib/server/http';
import {
  attachAdminSessionCookie,
  isAdminConfigured,
  mintAdminSessionToken,
  rateLimitAdminLogin,
  verifyAdminCredential,
  verifyGateKey,
} from '@/lib/server/adminAuth';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  if (!isAdminConfigured()) throw new ApiError(404, 'Not found');
  rateLimitAdminLogin(req);

  const body = await readJson<{ gateKey?: unknown; password?: unknown }>(req);
  const gateKey = typeof body.gateKey === 'string' ? body.gateKey : '';
  const password = typeof body.password === 'string' ? body.password : '';

  // Require valid stealth gate key so unauthenticated probes cannot brute-force without the secret URL key
  if (!verifyGateKey(gateKey)) {
    throw new ApiError(404, 'Not found');
  }
  if (!verifyAdminCredential(password)) {
    throw new ApiError(401, 'Invalid admin credentials.');
  }

  const token = mintAdminSessionToken();
  const res = NextResponse.json({ ok: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  return attachAdminSessionCookie(res, token);
});
