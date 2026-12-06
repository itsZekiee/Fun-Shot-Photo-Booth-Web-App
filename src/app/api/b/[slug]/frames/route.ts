import { authSlug, registerFrame } from '@/lib/server/booth';
import { json, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  const s = await authSlug((await params).slug);
  const body = await readJson(req);
  await registerFrame(s, 'RIGHT', body.rowIndex, body.key);
  return json({ ok: true });
});
