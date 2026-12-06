import { authP1, submitFeedback, type FeedbackInput } from '@/lib/server/booth';
import { assertNotBot, json, p1Token, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Host feedback endpoint — mirrors /api/b/[slug]/feedback and triggers the funshot thank-you email. */
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  rateLimit(req, 'feedback', 10, 60 * 60 * 1000);
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  const body = await readJson<FeedbackInput & Record<string, unknown>>(req);
  assertNotBot(body);
  const originHint = req.headers.get('origin') || req.nextUrl.origin;
  return json(await submitFeedback(s, body, originHint), 201);
});
