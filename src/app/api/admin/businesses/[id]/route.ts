import { NextRequest } from 'next/server';
import { setAdminBusinessStatus } from '@/lib/server/admin';
import { requireAdmin } from '@/lib/server/adminAuth';
import { ApiError, json, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req: NextRequest, { params }) => {
  requireAdmin(req);
  const { id } = await params;
  const body = await readJson<{ status?: unknown; action?: unknown }>(req);

  let nextStatus: 'ACTIVE' | 'SUSPENDED' | null = null;
  if (body.status === 'ACTIVE' || body.action === 'REACTIVATE') nextStatus = 'ACTIVE';
  else if (body.status === 'SUSPENDED' || body.action === 'SUSPEND') nextStatus = 'SUSPENDED';

  if (!nextStatus) {
    throw new ApiError(400, 'Provide status ("ACTIVE" | "SUSPENDED") or action ("SUSPEND" | "REACTIVATE").');
  }
  const business = await setAdminBusinessStatus(id, nextStatus);
  return json({ business });
});
