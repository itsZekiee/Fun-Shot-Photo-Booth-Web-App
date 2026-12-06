import { NextResponse } from 'next/server';
import { clearAdminSessionCookie } from '@/lib/server/adminAuth';
import { route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async () => {
  const res = NextResponse.json({ ok: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  return clearAdminSessionCookie(res);
});
