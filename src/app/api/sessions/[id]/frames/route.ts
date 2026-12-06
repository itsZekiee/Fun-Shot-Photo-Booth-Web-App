import { authP1, registerFrame } from '@/lib/server/booth';
import { json, p1Token, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  const body = await readJson(req);
  await registerFrame(s, 'LEFT', body.rowIndex, body.key);
  return json({ ok: true });
});
