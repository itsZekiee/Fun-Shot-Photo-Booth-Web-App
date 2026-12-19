import { NextRequest } from 'next/server';
import { assertBusinessModeEnabled, getPublicKioskConfig } from '@/lib/server/business';
import { ApiError, json, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = route<{ params: Promise<{ slug: string }> }>(async (_req: NextRequest, { params }) => {
  assertBusinessModeEnabled();
  const { slug } = await params;
  const kiosk = await getPublicKioskConfig(slug);
  if (!kiosk) throw new ApiError(404, 'Kiosk not found or inactive.', 'KIOSK_NOT_FOUND');
  return json({ kiosk });
});
