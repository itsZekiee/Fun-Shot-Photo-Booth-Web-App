import { authP1, confirmHost } from '@/lib/server/booth';
import { json, p1Token, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** READY_TO_SHARE: all four left shots confirmed => the invite link unlocks. */
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  const shareSlug = await confirmHost(s);
  return json({ status: 'READY_TO_SHARE', shareSlug });
});
