import { NextRequest } from 'next/server';
import { json, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { listAdminFeedback } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: NextRequest) => {
  requireAdmin(req);
  const filter = req.nextUrl.searchParams.get('filter') ?? 'all';
  const search = req.nextUrl.searchParams.get('search') ?? '';
  const data = await listAdminFeedback({ filter, search });
  return json(data);
});
