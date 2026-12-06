import { NextRequest } from 'next/server';
import { trackServerEvent } from '@/lib/server/analytics';
import { ApiError, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Client-side beacon endpoint strictly for non-PII strip_exported analytics events. */
export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'analytics', 60, 60 * 60 * 1000);
  const body = await readJson<{ event?: unknown; format?: unknown; hasSong?: unknown; themeId?: unknown }>(req);
  if (body.event !== 'strip_exported') throw new ApiError(400, 'Unsupported analytics event');
  const format = typeof body.format === 'string' && ['png', 'jpg', 'mp4'].includes(body.format) ? body.format : 'png';
  await trackServerEvent('strip_exported', {
    format,
    hasSong: !!body.hasSong,
    themeId: typeof body.themeId === 'string' ? body.themeId : 'unknown',
  });
  return json({ ok: true });
});
