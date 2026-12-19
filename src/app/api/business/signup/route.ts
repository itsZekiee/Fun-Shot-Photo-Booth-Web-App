import { NextRequest } from 'next/server';
import { signupBusiness } from '@/lib/server/business';
import { assertNotBot, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'biz-signup', 10, 60 * 60 * 1000);
  const body = await readJson(req);
  assertNotBot(body);
  const originHint = req.headers.get('origin') || req.nextUrl.origin;
  const result = await signupBusiness(body, originHint);
  return json(result, 201);
});
