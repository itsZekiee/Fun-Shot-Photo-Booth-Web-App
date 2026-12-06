import { authSlug, presignComposite } from '@/lib/server/booth';
import { json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  rateLimit(req, 'composite', 10, 60 * 60 * 1000);
  const s = await authSlug((await params).slug);
  const body = await readJson(req).catch(() => ({}) as Record<string, unknown>);
  return json(await presignComposite(s, (body.contentType as string | undefined) ?? 'image/jpeg'));
});
