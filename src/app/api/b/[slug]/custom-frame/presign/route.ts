import { authSlug, presignCustomFrame } from '@/lib/server/booth';
import { verifyToken } from '@/lib/server/crypto';
import { ApiError, json, p1Token, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Custom frame uploads are restricted strictly to Person 1 (the host). */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  rateLimit(req, 'custom-frame', 20, 60 * 60 * 1000);
  const s = await authSlug((await params).slug);
  if (!verifyToken(p1Token(req), s.p1_token_hash)) {
    throw new ApiError(403, 'Only Person 1 (the host) can upload a custom frame.', 'HOST_ONLY');
  }
  const body = await readJson(req).catch(() => ({}) as Record<string, unknown>);
  return json(await presignCustomFrame(s, (body.contentType as string | undefined) ?? 'image/png'));
});
