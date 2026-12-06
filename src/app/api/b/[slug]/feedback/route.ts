import { authSlug, submitFeedback, type FeedbackInput } from '@/lib/server/booth';
import { assertNotBot, json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/**
 * Saves feedback, publishes to public gallery ONLY on explicit consentPublicGallery === true,
 * and sends the automated funshot thank-you email to Person 1 when p1_email is on file.
 */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  rateLimit(req, 'feedback', 10, 60 * 60 * 1000);
  const s = await authSlug((await params).slug);
  const body = await readJson<FeedbackInput & Record<string, unknown>>(req);
  assertNotBot(body);
  const originHint = req.headers.get('origin') || req.nextUrl.origin;
  return json(await submitFeedback(s, body, originHint), 201);
});
