import { NextRequest } from 'next/server';
import { MAX_CUSTOM_FRAME_BYTES } from '@/lib/ids';
import { presignBusinessFrame, requireBusiness } from '@/lib/server/business';
import { ApiError, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'biz-frame-presign', 40, 60 * 60 * 1000);
  const biz = await requireBusiness(req);
  const body = await readJson(req);
  if (body.sizeBytes !== undefined && Number(body.sizeBytes) > MAX_CUSTOM_FRAME_BYTES) {
    throw new ApiError(400, 'Custom frame image must be 8 MB or smaller.');
  }
  const contentType = typeof body.contentType === 'string' ? body.contentType : 'image/png';
  return json(await presignBusinessFrame(biz, body.name ?? body.slug ?? 'frame', contentType));
});
