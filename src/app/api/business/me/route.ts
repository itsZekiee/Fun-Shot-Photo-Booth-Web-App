import { NextRequest } from 'next/server';
import { getBusinessStats, listBusinessFrames, requireBusiness, updateBusinessProfile } from '@/lib/server/business';
import { json, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: NextRequest) => {
  const business = await requireBusiness(req);
  const [frames, stats] = await Promise.all([listBusinessFrames(business.id, true), getBusinessStats(business.id)]);
  return json({ business, frames, stats });
});

export const PATCH = route(async (req: NextRequest) => {
  const business = await requireBusiness(req);
  const body = await readJson(req);
  const updated = await updateBusinessProfile(business, body);
  return json({ business: updated });
});
