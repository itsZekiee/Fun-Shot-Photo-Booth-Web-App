import { authSlug, completePartner } from '@/lib/server/booth';
import { json, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** P2 confirms all four right shots => COMPLETED (Export Studio unlocks). */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (_req, { params }) => {
  const s = await authSlug((await params).slug);
  await completePartner(s);
  return json({ status: 'COMPLETED' });
});
