import { NextRequest } from 'next/server';
import { json, readJson, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { createFrameTemplate, listFrameTemplates, type FrameTemplateInput } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: NextRequest) => {
  requireAdmin(req);
  const templates = await listFrameTemplates(true);
  return json({ templates });
});

export const POST = route(async (req: NextRequest) => {
  requireAdmin(req);
  const body = await readJson<FrameTemplateInput>(req);
  const template = await createFrameTemplate(body);
  return json({ template }, 201);
});
