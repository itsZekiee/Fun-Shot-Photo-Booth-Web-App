import { NextRequest } from 'next/server';
import { json, route } from '@/lib/server/http';
import { requireAdmin } from '@/lib/server/adminAuth';
import { cleanupExpired } from '@/lib/server/booth';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  requireAdmin(req);
  const result = await cleanupExpired();
  return json({ ok: true, ...result });
});
