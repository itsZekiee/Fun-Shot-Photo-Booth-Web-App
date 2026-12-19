import { NextRequest, NextResponse } from 'next/server';
import { BUSINESS_COOKIE_NAME, clearBusinessSessionCookie, revokeBusinessSession } from '@/lib/server/business';
import { route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  const token = req.cookies.get(BUSINESS_COOKIE_NAME)?.value;
  await revokeBusinessSession(token);
  const res = NextResponse.json({ ok: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  return clearBusinessSessionCookie(res);
});
