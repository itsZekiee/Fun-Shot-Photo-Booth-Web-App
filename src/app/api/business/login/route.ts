import { NextRequest, NextResponse } from 'next/server';
import { attachBusinessSessionCookie, loginBusinessWithPassword, requestBusinessLogin } from '@/lib/server/business';
import { assertNotBot, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'biz-login', 15, 15 * 60 * 1000);
  const body = await readJson(req);
  assertNotBot(body);

  if (typeof body.password === 'string' && body.password.length > 0) {
    const { sessionToken, business } = await loginBusinessWithPassword(body.email ?? body.ownerEmail, body.password);
    const res = NextResponse.json({ ok: true, signedIn: true, business }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
    return attachBusinessSessionCookie(res, sessionToken);
  }

  const originHint = req.headers.get('origin') || req.nextUrl.origin;
  const result = await requestBusinessLogin(body.email ?? body.ownerEmail, originHint);
  return json(result, 200);
});
