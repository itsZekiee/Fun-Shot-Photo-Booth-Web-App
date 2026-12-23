import { NextRequest } from 'next/server';
import { trackServerEvent } from '@/lib/server/analytics';
import { ApiError, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Client-side beacon endpoint strictly for non-PII export & thermal print analytics events. */
export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'analytics', 60, 60 * 60 * 1000);
  const body = await readJson<{
    event?: unknown;
    format?: unknown;
    hasSong?: unknown;
    themeId?: unknown;
    widthMm?: unknown;
    ditherMode?: unknown;
    method?: unknown;
    businessId?: unknown;
    sessionId?: unknown;
  }>(req);

  const sessionId = typeof body.sessionId === 'string' ? body.sessionId : null;

  if (body.event === 'strip_exported') {
    const format = typeof body.format === 'string' && ['png', 'jpg', 'mp4'].includes(body.format) ? body.format : 'png';
    await trackServerEvent(
      'strip_exported',
      {
        format,
        hasSong: !!body.hasSong,
        themeId: typeof body.themeId === 'string' ? body.themeId : 'unknown',
      },
      sessionId,
    );
    return json({ ok: true });
  }

  if (body.event === 'thermal_print_triggered') {
    const widthMm = Number(body.widthMm) === 80 ? 80 : 58;
    const ditherMode =
      typeof body.ditherMode === 'string' && ['color', 'grayscale', 'atkinson', 'floyd_steinberg', 'threshold'].includes(body.ditherMode)
        ? body.ditherMode
        : 'color';
    const method =
      typeof body.method === 'string' && ['browser', 'webusb', 'bluetooth'].includes(body.method)
        ? body.method
        : 'browser';
    await trackServerEvent(
      'thermal_print_triggered',
      {
        widthMm,
        ditherMode,
        method,
        themeId: typeof body.themeId === 'string' ? body.themeId : 'unknown',
        ...(typeof body.businessId === 'string' ? { businessId: body.businessId } : {}),
      },
      sessionId,
    );
    return json({ ok: true });
  }

  throw new ApiError(400, 'Unsupported analytics event');
});
