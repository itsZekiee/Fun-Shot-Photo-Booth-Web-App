import { NextRequest } from 'next/server';
import { json, readJson, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { presignTemplateOverlay } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  requireAdmin(req);
  const body = await readJson<{ slug?: unknown; contentType?: unknown }>(req);
  const contentType = typeof body.contentType === 'string' ? body.contentType : 'image/png';
  const upload = await presignTemplateOverlay(body.slug, contentType);
  return json(upload);
});
