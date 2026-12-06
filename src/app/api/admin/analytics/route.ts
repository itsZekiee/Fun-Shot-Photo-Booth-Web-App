import { NextRequest } from 'next/server';
import { json, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { getAdminAnalytics } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: NextRequest) => {
  requireAdmin(req);
  const daysParam = Number(req.nextUrl.searchParams.get('days') ?? '30');
  const data = await getAdminAnalytics(daysParam === 14 ? 14 : 30);
  return json(data);
});
