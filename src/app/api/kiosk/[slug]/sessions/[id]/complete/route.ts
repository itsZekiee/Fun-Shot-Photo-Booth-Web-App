import { NextRequest } from 'next/server';
import { completeKioskSession } from '@/lib/server/business';
import { json, p1Token, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ slug: string; id: string }> }>(async (req: NextRequest, { params }) => {
  const { slug, id } = await params;
  const body = await readJson(req).catch(() => ({} as Record<string, unknown>));
  const result = await completeKioskSession(slug, id, p1Token(req), body.captureMode);
  return json(result);
});
