import { NextRequest, NextResponse } from 'next/server';
import { attachBusinessSessionCookie, verifyMagicLinkToken } from '@/lib/server/business';
import { ApiError } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  const acceptJson = req.headers.get('accept')?.includes('application/json') && !req.headers.get('accept')?.includes('text/html');

  try {
    const { sessionToken, business } = await verifyMagicLinkToken(token);
    if (acceptJson) {
      const res = NextResponse.json({ ok: true, business }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
      return attachBusinessSessionCookie(res, sessionToken);
    }
    const target = new URL('/business', req.url);
    const res = NextResponse.redirect(target, 302);
    return attachBusinessSessionCookie(res, sessionToken);
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 400;
    const message = e instanceof ApiError ? e.message : 'Invalid or expired sign-in link.';
    if (acceptJson) {
      return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
    }
    const failUrl = new URL('/business/login', req.url);
    failUrl.searchParams.set('error', message);
    return NextResponse.redirect(failUrl, 302);
  }
}
