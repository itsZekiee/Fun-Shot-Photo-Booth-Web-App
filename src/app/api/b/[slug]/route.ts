import {
  authSlug,
  deleteSessionPermanently,
  getSessionById,
  getSessionBySlug,
  sessionView,
  updateSettings,
  type SettingsPatch,
} from '@/lib/server/booth';
import { ApiError, json, p1Token, readJson, route } from '@/lib/server/http';
import { verifyToken } from '@/lib/server/crypto';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ slug: string }> };

/**
 * Invite link validation endpoint:
 * - 404 if session does not exist
 * - 410 if expired (expires_at <= NOW())
 * - 403 Forbidden while status === 'DRAFT_P1_SHOOTING' ("Invite Locked Until Person 1 Finishes 4 Shots")
 * - 200 with L1-L4, locked customization, and any R1-R4 once unlocked
 */
export const GET = route<Ctx>(async (_req, { params }) => {
  const { slug } = await params;
  const s = await authSlug(slug);
  return json(await sessionView(s, { includeSlug: true }));
});

/**
 * Strict role ownership: Person 2 CANNOT overwrite Person 1's chosen frame, custom frame,
 * custom texts, typography, or song. Only a valid Person 1 x-p1-token may PATCH settings.
 */
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const s = await authSlug(slug);
  if (!verifyToken(p1Token(req), s.p1_token_hash)) {
    throw new ApiError(403, 'Only Person 1 (the host) can edit frame, typography, or song settings.', 'HOST_ONLY');
  }
  await updateSettings(s, await readJson<SettingsPatch>(req));
  return json(await sessionView(await getSessionById(s.id), { includeSlug: true }));
});

/** "Delete Strip Permanently". Holder of the unlocked link (or the host token at any time) may delete. */
export const DELETE = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const s = await getSessionBySlug(slug);
  const isHost = verifyToken(p1Token(req), s.p1_token_hash);
  if (s.status === 'DRAFT_P1_SHOOTING' && !isHost) throw new ApiError(403, 'Not allowed', 'LOCKED');
  await deleteSessionPermanently(s);
  return json({ deleted: true });
});
