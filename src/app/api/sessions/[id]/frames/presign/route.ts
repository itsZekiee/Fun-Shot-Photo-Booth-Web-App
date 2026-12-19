import { authP1, presignFrame } from '@/lib/server/booth';
import { json, p1Token, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  rateLimit(req, 'presign', 120, 60 * 60 * 1000);
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  const body = await readJson(req);
  const side = s.mode === 'KIOSK_IN_PERSON' && body.side === 'RIGHT' ? 'RIGHT' : 'LEFT';
  return json(await presignFrame(s, side, body.rowIndex, body.contentType as string | undefined));
});
