import { NextRequest } from 'next/server';
import { json, readJson, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { purgeSessionById, removeGalleryItem, toggleGalleryPin } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const PATCH = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  const body = await readJson<{ pinned?: unknown }>(req);
  const result = await toggleGalleryPin(id, !!body.pinned);
  return json({ ok: true, ...result });
});

export const DELETE = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  const purgeSessionId = req.nextUrl.searchParams.get('purgeSessionId');
  if (purgeSessionId) {
    await purgeSessionById(purgeSessionId);
  } else {
    await removeGalleryItem(id);
  }
  return json({ ok: true });
});
