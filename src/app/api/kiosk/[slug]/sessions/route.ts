import { NextRequest } from 'next/server';
import { createKioskSession } from '@/lib/server/business';
import { json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req: NextRequest, { params }) => {
  rateLimit(req, 'kiosk-create', 90, 60 * 60 * 1000);
  const { slug } = await params;
  const body = await readJson(req).catch(() => ({} as Record<string, unknown>));
  const created = await createKioskSession(slug, body);
  return json(created, 201);
});
