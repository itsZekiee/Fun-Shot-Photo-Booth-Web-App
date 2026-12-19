import { NextRequest } from 'next/server';
import { MAX_BUSINESS_LOGO_BYTES } from '@/lib/ids';
import { presignBusinessLogo, requireBusiness } from '@/lib/server/business';
import { ApiError, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'biz-logo-presign', 30, 60 * 60 * 1000);
  const biz = await requireBusiness(req);
  const body = await readJson(req);
  if (body.sizeBytes !== undefined && Number(body.sizeBytes) > MAX_BUSINESS_LOGO_BYTES) {
    throw new ApiError(400, 'Logo image must be 2 MB or smaller.');
  }
  const contentType = typeof body.contentType === 'string' ? body.contentType : 'image/png';
  return json(await presignBusinessLogo(biz, contentType));
});
