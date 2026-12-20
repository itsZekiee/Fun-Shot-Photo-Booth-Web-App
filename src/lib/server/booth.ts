import { revalidatePath } from 'next/cache';
import { getDb } from './db';
import { ApiError } from './http';
import { hashToken, newSlug, newToken, randomId, verifyToken } from './crypto';
import { ALLOWED_FRAME_TYPES, deleteObjects, presignUpload, readUrl } from './storage';
import { isValidEmail, normalizeEmail, sendHostThankYouEmail, sendPartnerInviteEmail } from './email';
import { trackServerEvent } from './analytics';
import {
  CUSTOM_FONTS,
  CUSTOM_FRAME_MODES,
  FEEDBACK_TAGS,
  FILTER_IDS,
  MAX_FONT_SIZE,
  MAX_SNIPPET_SEC,
  MAX_TEXT_LEN,
  MIN_FONT_SIZE,
  MIN_SNIPPET_SEC,
  ROWS,
  TEXT_ALIGNS,
  THEME_IDS,
  getThemeRowCount,
  isStudioLayoutTheme,
  normalizeFilterPreset,
  type CustomFontFamily,
  type CustomTextConfig,
  type DynamicFrameTemplate,
  type SessionMode,
  type SessionStatus,
  type TextAlign,
} from '../ids';

export type Side = 'LEFT' | 'RIGHT';

export interface SessionRow {
  id: string;
  share_slug: string;
  status: SessionStatus;
  business_id: string | null;
  mode: SessionMode;
  p1_token_hash: string;
  p1_email: string | null;
  p2_email: string | null;
  invite_sent_at: string | null;
  frame_template_id: string;
  custom_frame_url: string | null;
  frame_bg_color: string;
  filter_preset: string;
  custom_texts: CustomTextConfig;
  show_date_stamp: boolean;
  music_track_id: string | null;
  music_start_sec: number;
  music_duration_sec: number;
  p1_completed_at: string | null;
  p2_completed_at: string | null;
  expires_at: string;
  expired: boolean;
}

const TS = (c: string) => `to_char(${c}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS ${c}`;
const SESSION_COLS = `id, share_slug, status, business_id, COALESCE(mode, 'REMOTE_DUO') AS mode, p1_token_hash, p1_email, p2_email, ${TS('invite_sent_at')},
  frame_template_id, custom_frame_url, frame_bg_color, filter_preset, custom_texts, show_date_stamp,
  music_track_id, music_start_sec::float8 AS music_start_sec, music_duration_sec::float8 AS music_duration_sec,
  ${TS('p1_completed_at')}, ${TS('p2_completed_at')}, ${TS('expires_at')}, (expires_at <= NOW()) AS expired`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]{6,16}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_FILTER: Record<string, string> = {
  torn_paper_bw: 'natural',
  retro_35mm: 'natural',
  pop_art: 'natural',
  valentines: 'natural',
  y2k_chrome: 'natural',
  custom_upload: 'natural',
  layout_a: 'natural',
  layout_b: 'natural',
  layout_c: 'natural',
  layout_d: 'natural',
  layout_f: 'natural',
  layout_j: 'natural',
  layout_l_2: 'natural',
};

const cleanText = (v: unknown) => String(v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_TEXT_LEN);

export function sanitizeCustomTexts(raw: unknown, existing: CustomTextConfig = {}): CustomTextConfig {
  const src = (raw ?? {}) as Record<string, unknown>;
  const out: CustomTextConfig = { ...existing };
  if (typeof src.header === 'string') out.header = cleanText(src.header);
  if (typeof src.footer === 'string') out.footer = cleanText(src.footer);
  if (typeof src.fontFamily === 'string' && (CUSTOM_FONTS as readonly string[]).includes(src.fontFamily)) {
    out.fontFamily = src.fontFamily as CustomTextConfig['fontFamily'];
  }
  if (src.fontSize !== undefined) {
    const n = Math.round(Number(src.fontSize));
    if (Number.isFinite(n)) out.fontSize = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, n));
  }
  if (typeof src.textColor === 'string' && HEX_COLOR_RE.test(src.textColor)) {
    out.textColor = src.textColor;
  }
  if (typeof src.align === 'string' && (TEXT_ALIGNS as readonly string[]).includes(src.align)) {
    out.align = src.align as CustomTextConfig['align'];
  }
  if (typeof src.customFrameMode === 'string' && (CUSTOM_FRAME_MODES as readonly string[]).includes(src.customFrameMode)) {
    out.customFrameMode = src.customFrameMode as CustomTextConfig['customFrameMode'];
  }
  return out;
}

/* ------------------------------------------------------------------ lookup / auth */

export async function lookupDynamicTemplate(
  slug: string,
  includeInactive = false,
  businessId: string | null = null,
): Promise<DynamicFrameTemplate | null> {
  if ((THEME_IDS as readonly string[]).includes(slug)) return null;
  if (!/^[a-z0-9][a-z0-9_-]{1,62}$/.test(slug)) return null;
  try {
    const scopeSql = businessId ? '(business_id IS NULL OR business_id = $2)' : 'business_id IS NULL';
    const params = businessId ? [slug, businessId] : [slug];
    const rows = await (await getDb()).query<{
      id: string;
      slug: string;
      name: string;
      description: string | null;
      overlay_image_url: string;
      thumbnail_url: string | null;
      default_bg_color: string;
      default_filter_preset: string;
      default_font_family: string;
      default_font_size: number;
      default_text_color: string;
      default_align: string;
      sort_order: number;
      is_active: boolean;
    }>(
      `SELECT id, slug, name, description, overlay_image_url, thumbnail_url,
              default_bg_color, default_filter_preset, default_font_family, default_font_size,
              default_text_color, default_align, sort_order, is_active
       FROM frame_templates
       WHERE slug = $1 AND ${scopeSql} ${includeInactive ? '' : 'AND is_active = TRUE'}
       LIMIT 1`,
      params,
    );
    const r = rows[0];
    if (!r) return null;
    const overlayImageUrl =
      /^https?:\/\//i.test(r.overlay_image_url) || r.overlay_image_url.startsWith('/')
        ? r.overlay_image_url
        : await readUrl(r.overlay_image_url, { publicAsset: true });
    const thumbnailUrl = r.thumbnail_url
      ? /^https?:\/\//i.test(r.thumbnail_url) || r.thumbnail_url.startsWith('/')
        ? r.thumbnail_url
        : await readUrl(r.thumbnail_url, { publicAsset: true })
      : null;
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description,
      overlayImageUrl,
      thumbnailUrl,
      defaultBgColor: HEX_COLOR_RE.test(r.default_bg_color) ? r.default_bg_color : '#111111',
      defaultFilterPreset: normalizeFilterPreset(r.default_filter_preset, 'natural'),
      defaultFontFamily: (CUSTOM_FONTS as readonly string[]).includes(r.default_font_family)
        ? (r.default_font_family as CustomFontFamily)
        : 'Playfair Display',
      defaultFontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, r.default_font_size || 36)),
      defaultTextColor: HEX_COLOR_RE.test(r.default_text_color) ? r.default_text_color : '#1A1A1A',
      defaultAlign: (TEXT_ALIGNS as readonly string[]).includes(r.default_align) ? (r.default_align as TextAlign) : 'center',
      sortOrder: r.sort_order,
      isActive: r.is_active,
    };
  } catch {
    return null;
  }
}

export async function createSession(opts: {
  frameTemplateId?: unknown;
  filterPreset?: unknown;
  frameBgColor?: unknown;
  customTexts?: unknown;
  showDateStamp?: unknown;
} = {}) {
  let frame = 'torn_paper_bw';
  let dynTpl: DynamicFrameTemplate | null = null;
  if (typeof opts.frameTemplateId === 'string') {
    if ((THEME_IDS as readonly string[]).includes(opts.frameTemplateId)) {
      frame = opts.frameTemplateId;
    } else {
      dynTpl = await lookupDynamicTemplate(opts.frameTemplateId, false);
      if (dynTpl) frame = dynTpl.slug;
    }
  }
  const filter =
    typeof opts.filterPreset === 'string' && (FILTER_IDS as readonly string[]).includes(opts.filterPreset)
      ? opts.filterPreset
      : (dynTpl?.defaultFilterPreset ?? DEFAULT_FILTER[frame] ?? 'natural');
  const bgColor =
    typeof opts.frameBgColor === 'string' && HEX_COLOR_RE.test(opts.frameBgColor)
      ? opts.frameBgColor
      : (dynTpl?.defaultBgColor ?? (isStudioLayoutTheme(frame) ? '#0D0D0D' : '#111111'));
  const defaultTexts: CustomTextConfig = dynTpl
    ? {
        fontFamily: dynTpl.defaultFontFamily,
        fontSize: dynTpl.defaultFontSize,
        textColor: dynTpl.defaultTextColor,
        align: dynTpl.defaultAlign,
      }
    : {};
  const texts = opts.customTexts ? sanitizeCustomTexts(opts.customTexts, defaultTexts) : defaultTexts;
  const showDate = opts.showDateStamp === undefined ? true : !!opts.showDateStamp;

  const token = newToken();
  const db = await getDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const rows = await db.query<{ id: string }>(
        `INSERT INTO booth_sessions (share_slug, p1_token_hash, frame_template_id, frame_bg_color, filter_preset, custom_texts, show_date_stamp)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7) RETURNING id`,
        [newSlug(), hashToken(token), frame, bgColor, filter, JSON.stringify(texts), showDate],
      );
      void trackServerEvent('session_created', { themeId: frame, filterPreset: filter }, rows[0].id);
      return { sessionId: rows[0].id, p1Token: token, frameTemplateId: frame, filterPreset: filter };
    } catch (e: any) {
      if (e?.code !== '23505') throw e;
    }
  }
  throw new ApiError(500, 'Could not allocate a share link');
}

function assertLive(s: SessionRow) {
  if (s.status === 'EXPIRED' || s.expired) throw new ApiError(410, 'This booth has expired.', 'EXPIRED');
}

export async function getSessionById(id: string): Promise<SessionRow> {
  if (!UUID_RE.test(id)) throw new ApiError(404, 'Session not found');
  const rows = await (await getDb()).query<SessionRow>(`SELECT ${SESSION_COLS} FROM booth_sessions WHERE id = $1`, [id]);
  if (!rows[0]) throw new ApiError(404, 'Session not found');
  return rows[0];
}

export async function getSessionBySlug(slug: string): Promise<SessionRow> {
  if (!SLUG_RE.test(slug)) throw new ApiError(404, 'Booth not found');
  const rows = await (await getDb()).query<SessionRow>(`SELECT ${SESSION_COLS} FROM booth_sessions WHERE share_slug = $1`, [slug]);
  if (!rows[0]) throw new ApiError(404, 'Booth not found');
  return rows[0];
}

/** Person 1 (host) auth: knows the id AND holds the secret token issued at creation. */
export async function authP1(id: string, token: string | null): Promise<SessionRow> {
  const s = await getSessionById(id);
  if (!verifyToken(token, s.p1_token_hash)) throw new ApiError(401, 'Invalid host token', 'BAD_TOKEN');
  assertLive(s);
  return s;
}

/**
 * Person 2 (partner) access: the unlocked share slug is the capability.
 * The invite stays hidden — HTTP 403 — until Person 1 has confirmed all four left-column shots.
 */
export async function authSlug(slug: string): Promise<SessionRow> {
  const s = await getSessionBySlug(slug);
  assertLive(s);
  if (s.status === 'DRAFT_P1_SHOOTING') {
    throw new ApiError(403, 'This invite link is not unlocked yet — the host is still shooting.', 'LOCKED');
  }
  return s;
}

/* ------------------------------------------------------------------ views */

export interface FrameView {
  side: Side;
  rowIndex: number;
  url: string;
}

export async function frameViews(sessionId: string): Promise<FrameView[]> {
  const rows = await (await getDb()).query<{ side: Side; row_index: number; image_url: string }>(
    `SELECT side, row_index, image_url FROM booth_frames WHERE session_id = $1 ORDER BY side, row_index`,
    [sessionId],
  );
  return Promise.all(rows.map(async (r) => ({ side: r.side, rowIndex: r.row_index, url: await readUrl(r.image_url) })));
}

export async function sessionView(s: SessionRow, opts: { includeSlug: boolean; includeEmails?: boolean }) {
  const [customFrameUrl, dynamicTemplate] = await Promise.all([
    s.custom_frame_url ? readUrl(s.custom_frame_url) : Promise.resolve(null),
    lookupDynamicTemplate(s.frame_template_id, true, s.business_id),
  ]);
  return {
    ...(opts.includeSlug ? { shareSlug: s.share_slug } : {}),
    ...(opts.includeEmails
      ? { p1Email: s.p1_email, p2Email: s.p2_email, inviteSentAt: s.invite_sent_at }
      : { hasHostEmail: !!s.p1_email }),
    status: s.status,
    mode: s.mode,
    frameTemplateId: s.frame_template_id,
    dynamicTemplate,
    customFrameUrl,
    frameBgColor: s.frame_bg_color || '#111111',
    filterPreset: s.filter_preset,
    customTexts: s.custom_texts ?? {},
    showDateStamp: s.show_date_stamp,
    music: { trackId: s.music_track_id, startSec: s.music_start_sec, durationSec: s.music_duration_sec },
    p1CompletedAt: s.p1_completed_at,
    p2CompletedAt: s.p2_completed_at,
    expiresAt: s.expires_at,
    frames: await frameViews(s.id),
  };
}

/** Host view: the share slug is only disclosed once the invite is unlocked. */
export const hostView = (s: SessionRow) =>
  sessionView(s, { includeSlug: s.status !== 'DRAFT_P1_SHOOTING', includeEmails: true });

/* ------------------------------------------------------------------ frames & custom frame overlay */

function assertRow(row: unknown): number {
  const n = Number(row);
  if (!Number.isInteger(n) || n < 1 || n > ROWS) throw new ApiError(400, `rowIndex must be 1-${ROWS}`);
  return n;
}

function assertCanShoot(s: SessionRow, side: Side) {
  if (s.mode === 'KIOSK_IN_PERSON') {
    if (s.status === 'COMPLETED' || s.status === 'EXPIRED') {
      throw new ApiError(409, 'Kiosk session is already completed.', 'WRONG_STATE');
    }
    return;
  }
  if (side === 'LEFT' && s.status !== 'DRAFT_P1_SHOOTING') throw new ApiError(409, 'Left column is locked.', 'LOCKED_COLUMN');
  if (side === 'RIGHT' && s.status !== 'READY_TO_SHARE' && s.status !== 'P2_IN_PROGRESS') {
    throw new ApiError(409, 'Right column is not open for shooting.', 'WRONG_STATE');
  }
}

export async function presignFrame(s: SessionRow, side: Side, rowIndex: unknown, contentType = 'image/jpeg') {
  assertCanShoot(s, side);
  const row = assertRow(rowIndex);
  const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
  const key = `sessions/${s.id}/${side}/${row}-${randomId(12)}.${ext}`;
  return presignUpload(key, contentType);
}

export async function registerFrame(s: SessionRow, side: Side, rowIndex: unknown, key: unknown) {
  assertCanShoot(s, side);
  const row = assertRow(rowIndex);
  const re = new RegExp(`^sessions/${s.id}/${side}/${row}-[a-f0-9]{12}\\.(jpg|webp)$`);
  if (typeof key !== 'string' || !re.test(key)) throw new ApiError(400, 'Invalid storage key for this slot');
  const db = await getDb();
  const prev = await db.query<{ image_url: string }>(
    `SELECT image_url FROM booth_frames WHERE session_id=$1 AND side=$2 AND row_index=$3`,
    [s.id, side, row],
  );
  await db.query(
    `INSERT INTO booth_frames (session_id, side, row_index, image_url) VALUES ($1,$2,$3,$4)
     ON CONFLICT (session_id, side, row_index) DO UPDATE SET image_url = EXCLUDED.image_url, captured_at = NOW()`,
    [s.id, side, row, key],
  );
  if (prev[0] && prev[0].image_url !== key) await deleteObjects([prev[0].image_url]);
  if (side === 'RIGHT' && s.status === 'READY_TO_SHARE') {
    await db.query(`UPDATE booth_sessions SET status='P2_IN_PROGRESS' WHERE id=$1 AND status='READY_TO_SHARE'`, [s.id]);
  }
}

/** Pre-signed upload for a custom transparent PNG/WebP frame overlay (max 8 MB). */
export async function presignCustomFrame(s: SessionRow, contentType = 'image/png') {
  const ext = contentType === 'image/webp' ? 'webp' : 'png';
  const key = `frames/custom/${s.share_slug}-${randomId(8)}.${ext}`;
  return presignUpload(key, contentType, ALLOWED_FRAME_TYPES);
}

async function countFrames(sessionId: string, side: Side) {
  const r = await (await getDb()).query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM booth_frames WHERE session_id=$1 AND side=$2`,
    [sessionId, side],
  );
  return r[0].n;
}

/** Person 1 confirms all required left shots => invite unlocks. */
export async function confirmHost(s: SessionRow) {
  if (s.status !== 'DRAFT_P1_SHOOTING') return s.share_slug;
  const required = getThemeRowCount(s.frame_template_id);
  if ((await countFrames(s.id, 'LEFT')) < required) {
    throw new ApiError(409, `Capture all ${required} left-column shot${required === 1 ? '' : 's'} first.`, 'INCOMPLETE');
  }
  await (await getDb()).query(
    `UPDATE booth_sessions SET status='READY_TO_SHARE', p1_completed_at=NOW() WHERE id=$1 AND status='DRAFT_P1_SHOOTING'`,
    [s.id],
  );
  void trackServerEvent('p1_column_locked', { themeId: s.frame_template_id }, s.id);
  return s.share_slug;
}

export async function startPartner(s: SessionRow) {
  if (s.status === 'READY_TO_SHARE') {
    await (await getDb()).query(`UPDATE booth_sessions SET status='P2_IN_PROGRESS' WHERE id=$1 AND status='READY_TO_SHARE'`, [s.id]);
  }
}

export async function completePartner(s: SessionRow) {
  if (s.status === 'COMPLETED') return;
  if (s.status !== 'P2_IN_PROGRESS' && s.status !== 'READY_TO_SHARE') throw new ApiError(409, 'Booth is not in progress.', 'WRONG_STATE');
  const required = getThemeRowCount(s.frame_template_id);
  if ((await countFrames(s.id, 'RIGHT')) < required) {
    throw new ApiError(409, `Capture all ${required} right-column shot${required === 1 ? '' : 's'} first.`, 'INCOMPLETE');
  }
  await (await getDb()).query(
    `UPDATE booth_sessions SET status='COMPLETED', p2_completed_at=NOW() WHERE id=$1 AND status IN ('P2_IN_PROGRESS','READY_TO_SHARE')`,
    [s.id],
  );
  void trackServerEvent('p2_completed', { themeId: s.frame_template_id }, s.id);
}

/* ------------------------------------------------------------------ invite email */

export async function sendInviteEmail(
  s: SessionRow,
  input: { p2Email?: unknown; p1Email?: unknown; senderName?: unknown },
  originHint?: string | null,
) {
  if (s.status === 'DRAFT_P1_SHOOTING') {
    throw new ApiError(409, 'Finish and lock all four left shots before emailing your partner.', 'LOCKED');
  }
  if (s.invite_sent_at) {
    const elapsedMs = Date.now() - new Date(s.invite_sent_at).getTime();
    if (elapsedMs >= 0 && elapsedMs < 20_000) {
      throw new ApiError(429, 'Please wait a few seconds before resending the invite email.', 'COOLDOWN');
    }
  }
  const p2Email = normalizeEmail(input.p2Email);
  if (!p2Email) throw new ApiError(400, 'Please enter a valid email address for Person 2.');

  let p1Email = s.p1_email;
  if (input.p1Email !== undefined && input.p1Email !== null && String(input.p1Email).trim() !== '') {
    if (!isValidEmail(input.p1Email)) throw new ApiError(400, 'Please enter a valid host email address.');
    p1Email = normalizeEmail(input.p1Email);
  }

  const senderName =
    typeof input.senderName === 'string' && input.senderName.trim()
      ? input.senderName.replace(/[\r\n]+/g, ' ').trim().slice(0, 60)
      : null;

  const result = await sendPartnerInviteEmail({
    to: p2Email,
    shareSlug: s.share_slug,
    senderName,
    originHint,
  });

  const rows = await (await getDb()).query<{ invite_sent_at: string }>(
    `UPDATE booth_sessions SET p2_email=$1, p1_email=$2, invite_sent_at=NOW()
     WHERE id=$3 RETURNING ${TS('invite_sent_at')}`,
    [p2Email, p1Email, s.id],
  );
  void trackServerEvent('invite_email_sent', { provider: result.provider }, s.id);

  return { sent: result.sent, provider: result.provider, inviteSentAt: rows[0]?.invite_sent_at ?? new Date().toISOString() };
}

/* ------------------------------------------------------------------ settings */

export interface SettingsPatch {
  frameTemplateId?: unknown;
  customFrameKey?: unknown;
  frameBgColor?: unknown;
  filterPreset?: unknown;
  customTexts?: unknown;
  showDateStamp?: unknown;
  p1Email?: unknown;
  music?: { trackId?: unknown; startSec?: unknown; durationSec?: unknown } | null;
}

export async function updateSettings(s: SessionRow, patch: SettingsPatch) {
  const sets: string[] = [];
  const vals: unknown[] = [];
  const add = (col: string, v: unknown, cast = '') => {
    vals.push(v);
    sets.push(`${col} = $${vals.length}${cast}`);
  };

  if (patch.frameTemplateId !== undefined) {
    const idStr = String(patch.frameTemplateId);
    if (!(THEME_IDS as readonly string[]).includes(idStr)) {
      const dyn = await lookupDynamicTemplate(idStr, false, s.business_id);
      if (!dyn) throw new ApiError(400, 'Unknown frame template');
    }
    if (s.status !== 'DRAFT_P1_SHOOTING') {
      const targetRows = getThemeRowCount(idStr);
      const currentRows = getThemeRowCount(s.frame_template_id);
      if (targetRows !== currentRows) {
        const leftCount = await countFrames(s.id, 'LEFT');
        if (targetRows > leftCount) {
          throw new ApiError(409, `Cannot switch to a ${targetRows}-pose layout after locking ${leftCount} shot${leftCount === 1 ? '' : 's'}.`, 'ROW_MISMATCH');
        }
      }
    }
    add('frame_template_id', idStr);
  }

  let oldCustomFrameToDelete: string | null = null;
  if (patch.customFrameKey !== undefined) {
    if (patch.customFrameKey === null) {
      oldCustomFrameToDelete = s.custom_frame_url;
      add('custom_frame_url', null);
    } else {
      const re = new RegExp(`^frames/custom/${s.share_slug}-[a-f0-9]{8}\\.(png|webp)$`);
      if (typeof patch.customFrameKey !== 'string' || !re.test(patch.customFrameKey)) {
        throw new ApiError(400, 'Invalid custom frame key');
      }
      if (s.custom_frame_url && s.custom_frame_url !== patch.customFrameKey) {
        oldCustomFrameToDelete = s.custom_frame_url;
      }
      add('custom_frame_url', patch.customFrameKey);
      if (patch.frameTemplateId === undefined) add('frame_template_id', 'custom_upload');
    }
  }

  if (patch.frameBgColor !== undefined) {
    if (typeof patch.frameBgColor !== 'string' || !HEX_COLOR_RE.test(patch.frameBgColor)) {
      throw new ApiError(400, 'frameBgColor must be a 6-digit hex color (e.g. #111111)');
    }
    add('frame_bg_color', patch.frameBgColor);
  }

  if (patch.filterPreset !== undefined) {
    if (!(FILTER_IDS as readonly string[]).includes(patch.filterPreset as string)) throw new ApiError(400, 'Unknown filter preset');
    add('filter_preset', patch.filterPreset);
  }

  if (patch.customTexts !== undefined) {
    const merged = sanitizeCustomTexts(patch.customTexts, s.custom_texts ?? {});
    add('custom_texts', JSON.stringify(merged), '::jsonb');
  }

  if (patch.showDateStamp !== undefined) add('show_date_stamp', !!patch.showDateStamp);

  if (patch.p1Email !== undefined) {
    if (patch.p1Email === null || String(patch.p1Email).trim() === '') {
      add('p1_email', null);
    } else {
      const email = normalizeEmail(patch.p1Email);
      if (!email) throw new ApiError(400, 'Invalid email address');
      add('p1_email', email);
    }
  }

  if (patch.music !== undefined) {
    const m = patch.music;
    if (m === null || m.trackId === null || m.trackId === undefined) {
      add('music_track_id', null);
    } else {
      const trackId = String(m.trackId);
      if (!UUID_RE.test(trackId)) throw new ApiError(400, 'Invalid track');
      const t = await (await getDb()).query<{ duration_sec: number }>(
        `SELECT duration_sec FROM music_tracks WHERE id=$1 AND is_active`,
        [trackId],
      );
      if (!t[0]) throw new ApiError(400, 'Track not found');
      const start = Math.max(0, Number(m.startSec ?? 0));
      const dur = Math.min(MAX_SNIPPET_SEC, Math.max(MIN_SNIPPET_SEC, Number(m.durationSec ?? 12)));
      if (!Number.isFinite(start) || !Number.isFinite(dur) || start + dur > t[0].duration_sec + 0.01) {
        throw new ApiError(400, 'Snippet exceeds the track length');
      }
      add('music_track_id', trackId);
      add('music_start_sec', Math.round(start * 100) / 100);
      add('music_duration_sec', Math.round(dur * 100) / 100);
    }
  }

  if (!sets.length) return;
  vals.push(s.id);
  await (await getDb()).query(`UPDATE booth_sessions SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
  if (oldCustomFrameToDelete) await deleteObjects([oldCustomFrameToDelete]);
}

/* ------------------------------------------------------------------ feedback + gallery + thank-you email */

/** Home-page featured gallery cap (default 6). Full /gallery page holds a larger collection (up to 60). */
export function galleryCap() {
  const n = Number(process.env.GALLERY_CAP ?? 6);
  return Number.isInteger(n) && n >= 3 && n <= 24 ? n : 6;
}

const ARCHIVE_GALLERY_CAP = 60;

export async function presignComposite(s: SessionRow, contentType = 'image/jpeg') {
  if (s.status !== 'COMPLETED') throw new ApiError(409, 'Finish the strip first.', 'WRONG_STATE');
  const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
  return presignUpload(`gallery/${s.id}-${randomId(12)}.${ext}`, contentType);
}

export interface FeedbackInput {
  rating?: unknown;
  tags?: unknown;
  comment?: unknown;
  displayName?: unknown;
  p1Email?: unknown;
  consentPublicGallery?: unknown;
  compositeKey?: unknown;
}

export async function submitFeedback(s: SessionRow, input: FeedbackInput, originHint?: string | null) {
  if (s.status !== 'COMPLETED') throw new ApiError(409, 'Feedback opens once the strip is complete.', 'WRONG_STATE');
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be 1-5');
  const tags = Array.isArray(input.tags)
    ? [...new Set(input.tags.filter((t): t is string => typeof t === 'string' && (FEEDBACK_TAGS as readonly string[]).includes(t)))]
    : [];
  const comment = typeof input.comment === 'string' && input.comment.trim() ? input.comment.trim().slice(0, 1000) : null;
  const name =
    typeof input.displayName === 'string' && input.displayName.trim()
      ? input.displayName.replace(/[\r\n]+/g, ' ').trim().slice(0, 80)
      : null;
  const consent = input.consentPublicGallery === true;

  let hostEmail = s.p1_email;
  if (input.p1Email !== undefined && input.p1Email !== null && String(input.p1Email).trim() !== '') {
    const parsed = normalizeEmail(input.p1Email);
    if (!parsed) throw new ApiError(400, 'Invalid host email address');
    hostEmail = parsed;
    await (await getDb()).query(`UPDATE booth_sessions SET p1_email=$1 WHERE id=$2`, [hostEmail, s.id]);
  }

  const db = await getDb();
  let compositeKey: string | null = null;
  if (consent) {
    const re = new RegExp(`^gallery/${s.id}-[a-f0-9]{12}\\.(jpg|webp)$`);
    if (typeof input.compositeKey !== 'string' || !re.test(input.compositeKey)) {
      throw new ApiError(400, 'A composite image is required to publish to the gallery.', 'NO_COMPOSITE');
    }
    compositeKey = input.compositeKey;
  }

  const fbRows = await db.query<{ id: string }>(
    `INSERT INTO session_feedback (session_id, share_slug, frame_template_id, rating, tags, comment, display_name, consent_public_gallery)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) RETURNING id`,
    [s.id, s.share_slug, s.frame_template_id, rating, JSON.stringify(tags), comment, name, consent],
  );
  const feedbackId = fbRows[0]?.id;

  let published = false;
  if (consent && compositeKey) {
    const old = await db.query<{ composite_image_url: string }>(
      `SELECT composite_image_url FROM public_gallery_items WHERE session_id=$1`,
      [s.id],
    );
    await db.query(
      `INSERT INTO public_gallery_items (session_id, composite_image_url, frame_template_id, display_name)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (session_id) DO UPDATE SET composite_image_url = EXCLUDED.composite_image_url,
         display_name = COALESCE(EXCLUDED.display_name, public_gallery_items.display_name), created_at = NOW()`,
      [s.id, compositeKey, s.frame_template_id, name],
    );
    if (old[0] && old[0].composite_image_url !== compositeKey) await deleteObjects([old[0].composite_image_url]);
    await rotateGallery();
    published = true;
    void trackServerEvent('gallery_opted_in', { themeId: s.frame_template_id }, s.id);
    revalidatePath('/');
    revalidatePath('/gallery');
  }
  void trackServerEvent('feedback_submitted', { rating, themeId: s.frame_template_id }, s.id);

  // Automated thank-you email to Person 1 if an email address is on file
  let thankYouSent = false;
  let emailProvider: 'smtp' | 'resend' | 'dev-log' | null = null;
  if (hostEmail) {
    try {
      const res = await sendHostThankYouEmail({
        to: hostEmail,
        shareSlug: s.share_slug,
        displayName: name,
        publishedToGallery: published,
        originHint,
      });
      if (res.sent && feedbackId) {
        thankYouSent = true;
        emailProvider = res.provider;
        await db.query(`UPDATE session_feedback SET thank_you_email_sent_at=NOW() WHERE id=$1`, [feedbackId]);
      }
    } catch (e) {
      // Never block feedback submission if transactional email fails
      console.error('[email] thank-you delivery failed:', e);
    }
  }

  return { published, thankYouSent, emailProvider };
}

/** Keeps the full community gallery bounded at ARCHIVE_GALLERY_CAP while the home page displays the latest galleryCap() (6). */
export async function rotateGallery() {
  const db = await getDb();
  const pinned = (
    await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM public_gallery_items WHERE featured_slot_index IS NOT NULL`)
  )[0].n;
  const keep = Math.max(ARCHIVE_GALLERY_CAP - pinned, galleryCap());
  const stale = await db.query<{ id: string; composite_image_url: string }>(
    `SELECT id, composite_image_url FROM public_gallery_items WHERE featured_slot_index IS NULL
     ORDER BY created_at DESC OFFSET $1`,
    [keep],
  );
  if (!stale.length) return;
  await db.query(`DELETE FROM public_gallery_items WHERE id = ANY($1::uuid[])`, [stale.map((r) => r.id)]);
  await deleteObjects(stale.map((r) => r.composite_image_url));
}

export interface GalleryItem {
  id: string;
  url: string;
  frameTemplateId: string;
  displayName: string | null;
  pinned: boolean;
  createdAt?: string;
}

export async function listGallery(limit = galleryCap()): Promise<GalleryItem[]> {
  const rows = await (await getDb()).query<{
    id: string;
    composite_image_url: string;
    frame_template_id: string;
    display_name: string | null;
    featured_slot_index: number | null;
    created_at: string;
  }>(
    `SELECT id, composite_image_url, frame_template_id, display_name, featured_slot_index, ${TS('created_at')}
     FROM public_gallery_items
     ORDER BY (featured_slot_index IS NULL), featured_slot_index, created_at DESC
     LIMIT $1`,
    [limit],
  );
  return Promise.all(
    rows.map(async (r) => ({
      id: r.id,
      url: await readUrl(r.composite_image_url, { publicAsset: true }),
      frameTemplateId: r.frame_template_id,
      displayName: r.display_name,
      pinned: r.featured_slot_index !== null,
      createdAt: r.created_at,
    })),
  );
}

export const listAllGallery = () => listGallery(ARCHIVE_GALLERY_CAP);

/* ------------------------------------------------------------------ deletion + TTL */

/** "Delete Strip Permanently": removes raw captures, custom frame, public composite, feedback and session row. */
export async function deleteSessionPermanently(s: SessionRow) {
  const db = await getDb();
  const keys = [
    ...(await db.query<{ image_url: string }>(`SELECT image_url FROM booth_frames WHERE session_id=$1`, [s.id])).map((r) => r.image_url),
    ...(await db.query<{ composite_image_url: string }>(`SELECT composite_image_url FROM public_gallery_items WHERE session_id=$1`, [s.id])).map((r) => r.composite_image_url),
    ...(s.custom_frame_url ? [s.custom_frame_url] : []),
  ];
  await deleteObjects(keys);
  await db.query(`DELETE FROM booth_sessions WHERE id=$1`, [s.id]);
  revalidatePath('/');
  revalidatePath('/gallery');
}

/** 48-hour raw-capture TTL. Public gallery composites survive until rotated out or deleted by the owner. */
export async function cleanupExpired() {
  const db = await getDb();
  const expired = await db.query<{ id: string; custom_frame_url: string | null }>(
    `SELECT id, custom_frame_url FROM booth_sessions WHERE expires_at < NOW() AND status <> 'EXPIRED'`,
  );
  let purgedFrames = 0;
  for (const { id, custom_frame_url } of expired) {
    const frames = await db.query<{ image_url: string }>(`SELECT image_url FROM booth_frames WHERE session_id=$1`, [id]);
    const keys = [...frames.map((f) => f.image_url), ...(custom_frame_url ? [custom_frame_url] : [])];
    await deleteObjects(keys);
    purgedFrames += frames.length;
    await db.query(`DELETE FROM booth_frames WHERE session_id=$1`, [id]);
    await db.query(
      `UPDATE booth_sessions SET status='EXPIRED', custom_texts='{}'::jsonb, custom_frame_url=NULL, p1_email=NULL, p2_email=NULL WHERE id=$1`,
      [id],
    );
  }
  const removed = await db.query<{ id: string }>(
    `DELETE FROM booth_sessions s WHERE s.status='EXPIRED'
       AND NOT EXISTS (SELECT 1 FROM public_gallery_items g WHERE g.session_id = s.id)
       AND NOT EXISTS (SELECT 1 FROM session_feedback f WHERE f.session_id = s.id)
     RETURNING s.id`,
  );
  // Also prune expired/consumed business auth tokens cleanly
  await db.query(`DELETE FROM business_auth_tokens WHERE expires_at < NOW() OR consumed_at IS NOT NULL`).catch(() => {});
  return { expiredSessions: expired.length, purgedFrames, deletedSessions: removed.length };
}

export async function listMusic() {
  return (await getDb()).query(
    `SELECT id, title, artist, mood_tag AS "moodTag", duration_sec AS "durationSec", audio_url AS "audioUrl"
     FROM music_tracks WHERE is_active ORDER BY title`,
  );
}
