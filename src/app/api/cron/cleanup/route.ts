import { NextRequest } from 'next/server';
import { cleanupExpired } from '@/lib/server/booth';
import { ApiError, json, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Vercel Cron target (see vercel.json). Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export const GET = route(async (req: NextRequest) => {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    if (req.headers.get('authorization') !== `Bearer ${secret}`) throw new ApiError(401, 'Unauthorized');
  } else if (process.env.NODE_ENV === 'production') {
    throw new ApiError(500, 'CRON_SECRET is not configured');
  }
  return json(await cleanupExpired());
});
