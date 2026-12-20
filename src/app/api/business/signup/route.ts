import { NextRequest, NextResponse } from 'next/server';
import { attachBusinessSessionCookie, signupBusiness } from '@/lib/server/business';
import { assertNotBot, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'biz-signup', 10, 60 * 60 * 1000);
  const body = await readJson(req);
  assertNotBot(body);
  const originHint = req.headers.get('origin') || req.nextUrl.origin;
  const { sessionToken, ...publicResult } = await signupBusiness(body, originHint);
  const res = NextResponse.json(
    { ...publicResult, signedIn: !!sessionToken },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
  if (sessionToken) attachBusinessSessionCookie(res, sessionToken);
  return res;
});
