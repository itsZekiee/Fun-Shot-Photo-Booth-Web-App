import { NextRequest } from 'next/server';
import { json, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { listAdminGallery } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: NextRequest) => {
  requireAdmin(req);
  const items = await listAdminGallery();
  return json({ items });
});
