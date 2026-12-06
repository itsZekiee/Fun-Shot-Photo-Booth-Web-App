import { NextRequest } from 'next/server';
import { json, readJson, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { deleteFeedback, markFeedbackReviewed } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const PATCH = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  const body = await readJson<{ reviewed?: unknown }>(req);
  await markFeedbackReviewed(id, body.reviewed !== false);
  return json({ ok: true });
});

export const DELETE = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  await deleteFeedback(id);
  return json({ ok: true });
});
