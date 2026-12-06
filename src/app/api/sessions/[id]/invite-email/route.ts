import { authP1, sendInviteEmail } from '@/lib/server/booth';
import { assertNotBot, json, p1Token, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Sends the funshot invite email to Person 2 once L1–L4 are locked (READY_TO_SHARE). */
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  rateLimit(req, 'invite-email', 10, 60 * 60 * 1000);
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  const body = await readJson(req);
  assertNotBot(body);
  const originHint = req.headers.get('origin') || req.nextUrl.origin;
  return json(
    await sendInviteEmail(
      s,
      { p2Email: body.p2Email, p1Email: body.p1Email, senderName: body.senderName },
      originHint,
    ),
  );
});
