import { authSlug, startPartner } from '@/lib/server/booth';
import { json, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** READY_TO_SHARE -> P2_IN_PROGRESS when Person 2 presses "Start my column". */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (_req, { params }) => {
  const s = await authSlug((await params).slug);
  await startPartner(s);
  return json({ ok: true });
});
