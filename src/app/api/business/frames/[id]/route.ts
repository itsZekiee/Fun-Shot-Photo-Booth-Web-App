import { NextRequest } from 'next/server';
import { deleteBusinessFrame, requireBusiness, updateBusinessFrame } from '@/lib/server/business';
import { json, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req: NextRequest, { params }) => {
  const biz = await requireBusiness(req);
  const { id } = await params;
  const body = await readJson(req);
  const frame = await updateBusinessFrame(biz, id, body);
  return json({ frame });
});

export const DELETE = route<{ params: Promise<{ id: string }> }>(async (req: NextRequest, { params }) => {
  const biz = await requireBusiness(req);
  const { id } = await params;
  await deleteBusinessFrame(biz, id);
  return json({ deleted: true });
});
