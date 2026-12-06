import { NextRequest } from 'next/server';
import { json, readJson, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { deleteFrameTemplate, updateFrameTemplate, type FrameTemplateInput } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const PATCH = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  const body = await readJson<FrameTemplateInput>(req);
  const template = await updateFrameTemplate(id, body);
  return json({ template });
});

export const DELETE = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  await deleteFrameTemplate(id);
  return json({ ok: true });
});
