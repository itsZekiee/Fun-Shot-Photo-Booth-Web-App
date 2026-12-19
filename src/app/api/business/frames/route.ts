import { NextRequest } from 'next/server';
import { createBusinessFrame, listBusinessFrames, requireBusiness } from '@/lib/server/business';
import { json, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: NextRequest) => {
  const biz = await requireBusiness(req);
  const frames = await listBusinessFrames(biz.id, true);
  return json({ frames });
});

export const POST = route(async (req: NextRequest) => {
  const biz = await requireBusiness(req);
  const body = await readJson(req);
  const frame = await createBusinessFrame(biz, body);
  return json({ frame }, 201);
});
