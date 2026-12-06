import { authSlug, presignFrame } from '@/lib/server/booth';
import { json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  rateLimit(req, 'presign', 120, 60 * 60 * 1000);
  const s = await authSlug((await params).slug);
  const body = await readJson(req);
  return json(await presignFrame(s, 'RIGHT', body.rowIndex, body.contentType as string | undefined));
});
