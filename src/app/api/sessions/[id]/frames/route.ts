import { authP1, registerFrame } from '@/lib/server/booth';
import { json, p1Token, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  const body = await readJson(req);
  const side = s.mode === 'KIOSK_IN_PERSON' && body.side === 'RIGHT' ? 'RIGHT' : 'LEFT';
  await registerFrame(s, side, body.rowIndex, body.key);
  return json({ ok: true });
});
