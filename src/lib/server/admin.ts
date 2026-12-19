import { revalidatePath } from 'next/cache';
import { getDb } from './db';
import { ApiError } from './http';
import { randomId } from './crypto';
import { ALLOWED_FRAME_TYPES, deleteObjects, presignUpload, readUrl } from './storage';
import { deleteSessionPermanently, getSessionById } from './booth';
import {
  BUILTIN_THEME_IDS,
  CUSTOM_FONTS,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  TEXT_ALIGNS,
  normalizeFilterPreset,
  type CustomFontFamily,
  type DynamicFrameTemplate,
  type TextAlign,
} from '../ids';

const TS = (c: string) => {
  const alias = c.includes('.') ? c.split('.').pop()! : c;
  return `to_char(${c}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS ${alias}`;
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEMPLATE_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,62}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/* ============================================================================
 * MODULE 1: REAL-TIME PRODUCT & FUNNEL ANALYTICS
 * ========================================================================== */

export interface WindowMetrics {
  sessionsCreated: number;
  p1Locked: number;
  p1UnlockRate: number;
  p2Joined: number;
  p2Completed: number;
  p2CompletionRate: number;
  invitesSent: number;
  thankYouEmailsSent: number;
  exportsPng: number;
  exportsJpg: number;
  exportsMp4: number;
  exportsTotal: number;
  galleryOptIns: number;
  galleryOptInRate: number;
}

export interface DailyTrendPoint {
  date: string;
  sessions: number;
  p1Locked: number;
  completed: number;
}

export interface AdminAnalyticsPayload {
  generatedAt: string;
  windows: {
    '24h': WindowMetrics;
    '7d': WindowMetrics;
    '30d': WindowMetrics;
    all: WindowMetrics;
  };
  dailyTrend: DailyTrendPoint[];
  popularFrames: { id: string; count: number }[];
  popularFilters: { id: string; count: number }[];
  popularMusic: { id: string; title: string; artist: string; moodTag: string; count: number }[];
  sessionHealth: {
    active: number;
    expiredPendingCleanup: number;
    expiredArchived: number;
    totalStoredFrames: number;
    publicGalleryCount: number;
  };
}

const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

async function computeWindowMetrics(intervalSql: string | null): Promise<WindowMetrics> {
  const db = await getDb();
  const whereSession = intervalSql ? `WHERE created_at >= NOW() - INTERVAL '${intervalSql}'` : '';
  const whereFeedback = intervalSql ? `WHERE created_at >= NOW() - INTERVAL '${intervalSql}'` : '';
  const whereEvents = intervalSql ? `AND created_at >= NOW() - INTERVAL '${intervalSql}'` : '';

  const [sessionStats, feedbackStats, exportStats] = await Promise.all([
    db.query<{
      total: number;
      p1_locked: number;
      p2_joined: number;
      p2_completed: number;
      invites_sent: number;
    }>(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE p1_completed_at IS NOT NULL OR status IN ('READY_TO_SHARE','P2_IN_PROGRESS','COMPLETED'))::int AS p1_locked,
        COUNT(*) FILTER (WHERE p2_completed_at IS NOT NULL OR status IN ('P2_IN_PROGRESS','COMPLETED'))::int AS p2_joined,
        COUNT(*) FILTER (WHERE p2_completed_at IS NOT NULL OR status = 'COMPLETED')::int AS p2_completed,
        COUNT(*) FILTER (WHERE invite_sent_at IS NOT NULL)::int AS invites_sent
       FROM booth_sessions ${whereSession}`,
    ),
    db.query<{ thank_you_sent: number; gallery_opt_ins: number }>(
      `SELECT
        COUNT(*) FILTER (WHERE thank_you_email_sent_at IS NOT NULL)::int AS thank_you_sent,
        COUNT(*) FILTER (WHERE consent_public_gallery = TRUE)::int AS gallery_opt_ins
       FROM session_feedback ${whereFeedback}`,
    ),
    db.query<{ fmt: string; n: number }>(
      `SELECT COALESCE(NULLIF(metadata->>'format', ''), NULLIF(meta->>'format', ''), 'png') AS fmt, COUNT(*)::int AS n
       FROM analytics_events
       WHERE event_name = 'strip_exported' ${whereEvents}
       GROUP BY fmt`,
    ),
  ]);

  const s = sessionStats[0] ?? { total: 0, p1_locked: 0, p2_joined: 0, p2_completed: 0, invites_sent: 0 };
  const f = feedbackStats[0] ?? { thank_you_sent: 0, gallery_opt_ins: 0 };

  let exportsPng = 0;
  let exportsJpg = 0;
  let exportsMp4 = 0;
  for (const row of exportStats) {
    if (row.fmt === 'jpg' || row.fmt === 'jpeg') exportsJpg += row.n;
    else if (row.fmt === 'mp4') exportsMp4 += row.n;
    else exportsPng += row.n;
  }

  return {
    sessionsCreated: s.total,
    p1Locked: s.p1_locked,
    p1UnlockRate: pct(s.p1_locked, s.total),
    p2Joined: s.p2_joined,
    p2Completed: s.p2_completed,
    p2CompletionRate: pct(s.p2_completed, s.p1_locked),
    invitesSent: s.invites_sent,
    thankYouEmailsSent: f.thank_you_sent,
    exportsPng,
    exportsJpg,
    exportsMp4,
    exportsTotal: exportsPng + exportsJpg + exportsMp4,
    galleryOptIns: f.gallery_opt_ins,
    galleryOptInRate: pct(f.gallery_opt_ins, s.p2_completed),
  };
}

export async function getAdminAnalytics(days = 30): Promise<AdminAnalyticsPayload> {
  const safeDays = days === 14 ? 14 : 30;
  const db = await getDb();

  const [w24h, w7d, w30d, wAll, dailyTrend, popularFrames, popularFilters, popularMusic, healthRows, frameCountRows, galleryCountRows] =
    await Promise.all([
      computeWindowMetrics('24 hours'),
      computeWindowMetrics('7 days'),
      computeWindowMetrics('30 days'),
      computeWindowMetrics(null),
      db.query<DailyTrendPoint>(
        `WITH days AS (
           SELECT generate_series(
             (CURRENT_DATE - ($1::int - 1) * INTERVAL '1 day')::date,
             CURRENT_DATE,
             INTERVAL '1 day'
           )::date AS d
         )
         SELECT
           to_char(days.d, 'YYYY-MM-DD') AS date,
           COUNT(s.id)::int AS sessions,
           COUNT(s.id) FILTER (WHERE s.p1_completed_at IS NOT NULL OR s.status IN ('READY_TO_SHARE','P2_IN_PROGRESS','COMPLETED'))::int AS "p1Locked",
           COUNT(s.id) FILTER (WHERE s.p2_completed_at IS NOT NULL OR s.status = 'COMPLETED')::int AS completed
         FROM days
         LEFT JOIN booth_sessions s ON DATE(s.created_at) = days.d
         GROUP BY days.d
         ORDER BY days.d ASC`,
        [safeDays],
      ),
      db.query<{ id: string; count: number }>(
        `SELECT frame_template_id AS id, COUNT(*)::int AS count
         FROM booth_sessions
         GROUP BY frame_template_id
         ORDER BY count DESC
         LIMIT 12`,
      ),
      db.query<{ id: string; count: number }>(
        `SELECT filter_preset AS id, COUNT(*)::int AS count
         FROM booth_sessions
         GROUP BY filter_preset
         ORDER BY count DESC
         LIMIT 12`,
      ),
      db.query<{ id: string; title: string; artist: string; moodTag: string; count: number }>(
        `SELECT m.id, m.title, m.artist, m.mood_tag AS "moodTag", COUNT(s.id)::int AS count
         FROM booth_sessions s
         JOIN music_tracks m ON m.id = s.music_track_id
         GROUP BY m.id, m.title, m.artist, m.mood_tag
         ORDER BY count DESC
         LIMIT 10`,
      ),
      db.query<{ active: number; pending_cleanup: number; archived: number }>(
        `SELECT
           COUNT(*) FILTER (WHERE status <> 'EXPIRED' AND expires_at > NOW())::int AS active,
           COUNT(*) FILTER (WHERE status <> 'EXPIRED' AND expires_at <= NOW())::int AS pending_cleanup,
           COUNT(*) FILTER (WHERE status = 'EXPIRED')::int AS archived
         FROM booth_sessions`,
      ),
      db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM booth_frames`),
      db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM public_gallery_items`),
    ]);

  const h = healthRows[0] ?? { active: 0, pending_cleanup: 0, archived: 0 };

  return {
    generatedAt: new Date().toISOString(),
    windows: { '24h': w24h, '7d': w7d, '30d': w30d, all: wAll },
    dailyTrend,
    popularFrames,
    popularFilters,
    popularMusic,
    sessionHealth: {
      active: h.active,
      expiredPendingCleanup: h.pending_cleanup,
      expiredArchived: h.archived,
      totalStoredFrames: frameCountRows[0]?.n ?? 0,
      publicGalleryCount: galleryCountRows[0]?.n ?? 0,
    },
  };
}

/* ============================================================================
 * MODULE 2: FEEDBACK STORAGE & COMMUNITY GALLERY MODERATION
 * ========================================================================== */

export interface AdminFeedbackItem {
  id: string;
  sessionId: string | null;
  shareSlug: string;
  frameTemplateId: string;
  rating: number;
  tags: string[];
  comment: string | null;
  displayName: string | null;
  consentPublicGallery: boolean;
  thankYouEmailSentAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  galleryItemId: string | null;
  galleryCompositeUrl: string | null;
  galleryPinned: boolean;
}

export interface AdminFeedbackResponse {
  summary: {
    totalCount: number;
    avgRating: number;
    fiveStarCount: number;
    lowRatingCount: number;
    galleryOptInCount: number;
    pendingReviewCount: number;
    tagDistribution: { tag: string; count: number }[];
  };
  items: AdminFeedbackItem[];
}

export async function listAdminFeedback(opts: { filter?: string; search?: string } = {}): Promise<AdminFeedbackResponse> {
  const db = await getDb();
  const rows = await db.query<{
    id: string;
    session_id: string | null;
    share_slug: string;
    frame_template_id: string;
    rating: number;
    tags: string[] | string;
    comment: string | null;
    display_name: string | null;
    consent_public_gallery: boolean;
    thank_you_email_sent_at: string | null;
    reviewed_at: string | null;
    created_at: string;
    gallery_item_id: string | null;
    composite_image_url: string | null;
    featured_slot_index: number | null;
  }>(
    `SELECT
       f.id, f.session_id,
       COALESCE(s.share_slug, f.share_slug, 'deleted') AS share_slug,
       COALESCE(s.frame_template_id, f.frame_template_id, 'unknown') AS frame_template_id,
       f.rating, f.tags, f.comment, f.display_name, f.consent_public_gallery,
       ${TS('f.thank_you_email_sent_at')}, ${TS('f.reviewed_at')}, ${TS('f.created_at')},
       g.id AS gallery_item_id, g.composite_image_url, g.featured_slot_index
     FROM session_feedback f
     LEFT JOIN booth_sessions s ON s.id = f.session_id
     LEFT JOIN public_gallery_items g ON g.session_id = f.session_id
     ORDER BY f.created_at DESC
     LIMIT 300`,
  );

  const allItems: AdminFeedbackItem[] = await Promise.all(
    rows.map(async (r) => {
      const parsedTags = Array.isArray(r.tags) ? r.tags : [];
      const compositeUrl = r.composite_image_url ? await readUrl(r.composite_image_url, { publicAsset: true }) : null;
      return {
        id: r.id,
        sessionId: r.session_id,
        shareSlug: r.share_slug,
        frameTemplateId: r.frame_template_id,
        rating: r.rating,
        tags: parsedTags,
        comment: r.comment,
        displayName: r.display_name,
        consentPublicGallery: r.consent_public_gallery,
        thankYouEmailSentAt: r.thank_you_email_sent_at,
        reviewedAt: r.reviewed_at,
        createdAt: r.created_at,
        galleryItemId: r.gallery_item_id,
        galleryCompositeUrl: compositeUrl,
        galleryPinned: r.featured_slot_index !== null,
      };
    }),
  );

  // Summary across all feedback rows
  const tagCounts = new Map<string, number>();
  let ratingSum = 0;
  let fiveStarCount = 0;
  let lowRatingCount = 0;
  let galleryOptInCount = 0;
  let pendingReviewCount = 0;

  for (const item of allItems) {
    ratingSum += item.rating;
    if (item.rating === 5) fiveStarCount++;
    if (item.rating <= 3 || item.tags.includes('Bug report')) lowRatingCount++;
    if (item.consentPublicGallery) galleryOptInCount++;
    if (!item.reviewedAt) pendingReviewCount++;
    for (const t of item.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  }

  const filter = opts.filter ?? 'all';
  const q = (opts.search ?? '').trim().toLowerCase();

  const filtered = allItems.filter((item) => {
    if (filter === '5star' && item.rating !== 5) return false;
    if (filter === 'low' && item.rating > 3 && !item.tags.includes('Bug report')) return false;
    if (filter === 'gallery' && !item.consentPublicGallery) return false;
    if (filter === 'pending' && item.reviewedAt !== null) return false;
    if (q) {
      const hay = [item.displayName ?? '', item.comment ?? '', item.shareSlug, item.frameTemplateId, ...item.tags]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return {
    summary: {
      totalCount: allItems.length,
      avgRating: allItems.length ? Math.round((ratingSum / allItems.length) * 100) / 100 : 0,
      fiveStarCount,
      lowRatingCount,
      galleryOptInCount,
      pendingReviewCount,
      tagDistribution: [...tagCounts.entries()]
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count),
    },
    items: filtered,
  };
}

export async function markFeedbackReviewed(id: string, reviewed: boolean) {
  if (!UUID_RE.test(id)) throw new ApiError(400, 'Invalid feedback ID');
  const rows = await (await getDb()).query<{ id: string }>(
    `UPDATE session_feedback SET reviewed_at = ${reviewed ? 'NOW()' : 'NULL'} WHERE id = $1 RETURNING id`,
    [id],
  );
  if (!rows[0]) throw new ApiError(404, 'Feedback entry not found');
}

export async function deleteFeedback(id: string) {
  if (!UUID_RE.test(id)) throw new ApiError(400, 'Invalid feedback ID');
  const rows = await (await getDb()).query<{ id: string }>(`DELETE FROM session_feedback WHERE id = $1 RETURNING id`, [id]);
  if (!rows[0]) throw new ApiError(404, 'Feedback entry not found');
}

export interface AdminGalleryItem {
  id: string;
  sessionId: string;
  shareSlug: string;
  sessionStatus: string;
  url: string;
  frameTemplateId: string;
  displayName: string | null;
  pinned: boolean;
  featuredSlotIndex: number | null;
  createdAt: string;
}

export async function listAdminGallery(): Promise<AdminGalleryItem[]> {
  const rows = await (await getDb()).query<{
    id: string;
    session_id: string;
    share_slug: string;
    status: string;
    composite_image_url: string;
    frame_template_id: string;
    display_name: string | null;
    featured_slot_index: number | null;
    created_at: string;
  }>(
    `SELECT g.id, g.session_id, s.share_slug, s.status, g.composite_image_url, g.frame_template_id,
            g.display_name, g.featured_slot_index, ${TS('g.created_at')}
     FROM public_gallery_items g
     JOIN booth_sessions s ON s.id = g.session_id
     ORDER BY (g.featured_slot_index IS NULL), g.featured_slot_index ASC, g.created_at DESC
     LIMIT 100`,
  );

  return Promise.all(
    rows.map(async (r) => ({
      id: r.id,
      sessionId: r.session_id,
      shareSlug: r.share_slug,
      sessionStatus: r.status,
      url: await readUrl(r.composite_image_url, { publicAsset: true }),
      frameTemplateId: r.frame_template_id,
      displayName: r.display_name,
      pinned: r.featured_slot_index !== null,
      featuredSlotIndex: r.featured_slot_index,
      createdAt: r.created_at,
    })),
  );
}

export async function toggleGalleryPin(galleryId: string, pinned: boolean) {
  if (!UUID_RE.test(galleryId)) throw new ApiError(400, 'Invalid gallery item ID');
  const db = await getDb();
  let slot: number | null = null;
  if (pinned) {
    const maxRow = await db.query<{ m: number | null }>(
      `SELECT MAX(featured_slot_index)::int AS m FROM public_gallery_items WHERE featured_slot_index IS NOT NULL`,
    );
    slot = (maxRow[0]?.m ?? 0) + 1;
  }
  const rows = await db.query<{ id: string }>(
    `UPDATE public_gallery_items SET featured_slot_index = $1 WHERE id = $2 RETURNING id`,
    [slot, galleryId],
  );
  if (!rows[0]) throw new ApiError(404, 'Gallery item not found');
  revalidatePath('/');
  revalidatePath('/gallery');
  return { pinned, featuredSlotIndex: slot };
}

export async function removeGalleryItem(galleryId: string) {
  if (!UUID_RE.test(galleryId)) throw new ApiError(400, 'Invalid gallery item ID');
  const db = await getDb();
  const rows = await db.query<{ composite_image_url: string }>(
    `DELETE FROM public_gallery_items WHERE id = $1 RETURNING composite_image_url`,
    [galleryId],
  );
  if (!rows[0]) throw new ApiError(404, 'Gallery item not found');
  await deleteObjects([rows[0].composite_image_url]);
  revalidatePath('/');
  revalidatePath('/gallery');
}

export async function purgeSessionById(sessionId: string) {
  const s = await getSessionById(sessionId);
  await deleteSessionPermanently(s);
}

/* ============================================================================
 * MODULE 3: DYNAMIC PRE-TEMPLATED FRAMES CATALOG (`frame_templates`)
 * ========================================================================== */

interface FrameTemplateRow {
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
  created_at: string;
}

async function resolveStorageOrHttpUrl(v: string | null): Promise<string | null> {
  if (!v) return null;
  if (/^https?:\/\//i.test(v) || v.startsWith('/')) return v;
  return readUrl(v, { publicAsset: true });
}

async function mapFrameTemplateRow(r: FrameTemplateRow): Promise<DynamicFrameTemplate> {
  const overlayUrl = (await resolveStorageOrHttpUrl(r.overlay_image_url)) ?? r.overlay_image_url;
  const thumbUrl = await resolveStorageOrHttpUrl(r.thumbnail_url);
  const font = (CUSTOM_FONTS as readonly string[]).includes(r.default_font_family)
    ? (r.default_font_family as CustomFontFamily)
    : 'Playfair Display';
  const align = (TEXT_ALIGNS as readonly string[]).includes(r.default_align) ? (r.default_align as TextAlign) : 'center';

  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    overlayImageUrl: overlayUrl,
    overlayStorageKey: r.overlay_image_url,
    thumbnailUrl: thumbUrl,
    defaultBgColor: HEX_COLOR_RE.test(r.default_bg_color) ? r.default_bg_color : '#111111',
    defaultFilterPreset: normalizeFilterPreset(r.default_filter_preset, 'natural'),
    defaultFontFamily: font,
    defaultFontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, r.default_font_size || 36)),
    defaultTextColor: HEX_COLOR_RE.test(r.default_text_color) ? r.default_text_color : '#1A1A1A',
    defaultAlign: align,
    sortOrder: r.sort_order,
    isActive: r.is_active,
    createdAt: r.created_at,
  };
}

export async function listFrameTemplates(includeInactive = false): Promise<DynamicFrameTemplate[]> {
  try {
    const rows = await (await getDb()).query<FrameTemplateRow>(
      `SELECT id, slug, name, description, overlay_image_url, thumbnail_url,
              default_bg_color, default_filter_preset, default_font_family, default_font_size,
              default_text_color, default_align, sort_order, is_active, ${TS('created_at')}
       FROM frame_templates
       WHERE business_id IS NULL ${includeInactive ? '' : 'AND is_active = TRUE'}
       ORDER BY sort_order ASC, created_at DESC`,
    );
    return Promise.all(rows.map(mapFrameTemplateRow));
  } catch (e) {
    console.warn('[frames] fallback to built-in defaults (DB query failed):', e);
    return [];
  }
}

export async function getFrameTemplateBySlug(slug: string, includeInactive = false): Promise<DynamicFrameTemplate | null> {
  if (!TEMPLATE_SLUG_RE.test(slug)) return null;
  try {
    const rows = await (await getDb()).query<FrameTemplateRow>(
      `SELECT id, slug, name, description, overlay_image_url, thumbnail_url,
              default_bg_color, default_filter_preset, default_font_family, default_font_size,
              default_text_color, default_align, sort_order, is_active, ${TS('created_at')}
       FROM frame_templates
       WHERE slug = $1 AND business_id IS NULL ${includeInactive ? '' : 'AND is_active = TRUE'}
       LIMIT 1`,
      [slug],
    );
    return rows[0] ? mapFrameTemplateRow(rows[0]) : null;
  } catch {
    return null;
  }
}

export async function presignTemplateOverlay(slugRaw: unknown, contentType = 'image/png') {
  const slug = String(slugRaw ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  if (!TEMPLATE_SLUG_RE.test(slug)) {
    throw new ApiError(400, 'Template slug must be 2-63 lowercase letters, numbers, underscores, or hyphens.');
  }
  const ext = contentType === 'image/webp' ? 'webp' : 'png';
  const key = `frames/templates/${slug}-${randomId(6)}.${ext}`;
  return presignUpload(key, contentType, ALLOWED_FRAME_TYPES);
}

export interface FrameTemplateInput {
  slug?: unknown;
  name?: unknown;
  description?: unknown;
  overlayStorageKey?: unknown;
  thumbnailStorageKey?: unknown;
  defaultBgColor?: unknown;
  defaultFilterPreset?: unknown;
  defaultFontFamily?: unknown;
  defaultFontSize?: unknown;
  defaultTextColor?: unknown;
  defaultAlign?: unknown;
  sortOrder?: unknown;
  isActive?: unknown;
}

const TEMPLATE_KEY_RE = /^frames\/templates\/[a-z0-9][a-z0-9_-]{1,62}-[a-f0-9]{6}\.(png|webp)$/;

export async function createFrameTemplate(input: FrameTemplateInput): Promise<DynamicFrameTemplate> {
  const slug = String(input.slug ?? '').trim().toLowerCase();
  if (!TEMPLATE_SLUG_RE.test(slug)) {
    throw new ApiError(400, 'Slug must be 2-63 lowercase characters (a-z, 0-9, _, -).');
  }
  if ((BUILTIN_THEME_IDS as readonly string[]).includes(slug) || slug === 'custom_upload') {
    throw new ApiError(400, `Slug "${slug}" is reserved by a built-in frame.`);
  }
  const name = String(input.name ?? '').trim().slice(0, 120);
  if (name.length < 2) throw new ApiError(400, 'Template name must be at least 2 characters.');
  const description =
    typeof input.description === 'string' && input.description.trim() ? input.description.trim().slice(0, 255) : null;

  const overlayKey = String(input.overlayStorageKey ?? '').trim();
  if (!TEMPLATE_KEY_RE.test(overlayKey)) {
    throw new ApiError(400, 'Please upload a valid transparent PNG or WebP frame overlay first.');
  }

  const thumbKey =
    typeof input.thumbnailStorageKey === 'string' && TEMPLATE_KEY_RE.test(input.thumbnailStorageKey)
      ? input.thumbnailStorageKey
      : null;

  const defaultBgColor =
    typeof input.defaultBgColor === 'string' && HEX_COLOR_RE.test(input.defaultBgColor) ? input.defaultBgColor : '#111111';
  const defaultFilterPreset = normalizeFilterPreset(input.defaultFilterPreset, 'natural');
  const defaultFontFamily =
    typeof input.defaultFontFamily === 'string' && (CUSTOM_FONTS as readonly string[]).includes(input.defaultFontFamily)
      ? input.defaultFontFamily
      : 'Playfair Display';
  const rawSize = Math.round(Number(input.defaultFontSize ?? 36));
  const defaultFontSize = Number.isFinite(rawSize) ? Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, rawSize)) : 36;
  const defaultTextColor =
    typeof input.defaultTextColor === 'string' && HEX_COLOR_RE.test(input.defaultTextColor) ? input.defaultTextColor : '#1A1A1A';
  const defaultAlign =
    typeof input.defaultAlign === 'string' && (TEXT_ALIGNS as readonly string[]).includes(input.defaultAlign)
      ? input.defaultAlign
      : 'center';
  const sortOrder = Number.isFinite(Number(input.sortOrder)) ? Math.round(Number(input.sortOrder)) : 100;
  const isActive = input.isActive === undefined ? true : !!input.isActive;

  try {
    const rows = await (await getDb()).query<FrameTemplateRow>(
      `INSERT INTO frame_templates (
         slug, name, description, overlay_image_url, thumbnail_url,
         default_bg_color, default_filter_preset, default_font_family, default_font_size,
         default_text_color, default_align, sort_order, is_active
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING id, slug, name, description, overlay_image_url, thumbnail_url,
                 default_bg_color, default_filter_preset, default_font_family, default_font_size,
                 default_text_color, default_align, sort_order, is_active, ${TS('created_at')}`,
      [
        slug,
        name,
        description,
        overlayKey,
        thumbKey,
        defaultBgColor,
        defaultFilterPreset,
        defaultFontFamily,
        defaultFontSize,
        defaultTextColor,
        defaultAlign,
        sortOrder,
        isActive,
      ],
    );
    revalidatePath('/');
    revalidatePath('/booth');
    return mapFrameTemplateRow(rows[0]);
  } catch (e: any) {
    if (e?.code === '23505') throw new ApiError(409, `A frame template with slug "${slug}" already exists.`);
    throw e;
  }
}

export async function updateFrameTemplate(id: string, patch: FrameTemplateInput): Promise<DynamicFrameTemplate> {
  if (!UUID_RE.test(id)) throw new ApiError(400, 'Invalid frame template ID');
  const db = await getDb();
  const existing = await db.query<FrameTemplateRow>(`SELECT * FROM frame_templates WHERE id = $1`, [id]);
  if (!existing[0]) throw new ApiError(404, 'Frame template not found');

  const sets: string[] = [];
  const vals: unknown[] = [];
  const add = (col: string, v: unknown) => {
    vals.push(v);
    sets.push(`${col} = $${vals.length}`);
  };

  if (patch.name !== undefined) {
    const name = String(patch.name).trim().slice(0, 120);
    if (name.length < 2) throw new ApiError(400, 'Template name must be at least 2 characters.');
    add('name', name);
  }
  if (patch.description !== undefined) {
    add('description', typeof patch.description === 'string' && patch.description.trim() ? patch.description.trim().slice(0, 255) : null);
  }

  let oldOverlayToDelete: string | null = null;
  if (patch.overlayStorageKey !== undefined) {
    const overlayKey = String(patch.overlayStorageKey).trim();
    if (!TEMPLATE_KEY_RE.test(overlayKey)) throw new ApiError(400, 'Invalid overlay storage key');
    if (existing[0].overlay_image_url !== overlayKey) oldOverlayToDelete = existing[0].overlay_image_url;
    add('overlay_image_url', overlayKey);
  }

  if (patch.defaultBgColor !== undefined) {
    if (typeof patch.defaultBgColor !== 'string' || !HEX_COLOR_RE.test(patch.defaultBgColor)) {
      throw new ApiError(400, 'defaultBgColor must be a 6-digit hex color');
    }
    add('default_bg_color', patch.defaultBgColor);
  }
  if (patch.defaultFilterPreset !== undefined) {
    add('default_filter_preset', normalizeFilterPreset(patch.defaultFilterPreset, 'natural'));
  }
  if (patch.defaultFontFamily !== undefined) {
    if (typeof patch.defaultFontFamily !== 'string' || !(CUSTOM_FONTS as readonly string[]).includes(patch.defaultFontFamily)) {
      throw new ApiError(400, 'Unsupported font family');
    }
    add('default_font_family', patch.defaultFontFamily);
  }
  if (patch.defaultFontSize !== undefined) {
    const n = Math.round(Number(patch.defaultFontSize));
    if (!Number.isFinite(n)) throw new ApiError(400, 'Invalid font size');
    add('default_font_size', Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, n)));
  }
  if (patch.defaultTextColor !== undefined) {
    if (typeof patch.defaultTextColor !== 'string' || !HEX_COLOR_RE.test(patch.defaultTextColor)) {
      throw new ApiError(400, 'defaultTextColor must be a 6-digit hex color');
    }
    add('default_text_color', patch.defaultTextColor);
  }
  if (patch.defaultAlign !== undefined) {
    if (typeof patch.defaultAlign !== 'string' || !(TEXT_ALIGNS as readonly string[]).includes(patch.defaultAlign)) {
      throw new ApiError(400, 'Invalid text alignment');
    }
    add('default_align', patch.defaultAlign);
  }
  if (patch.sortOrder !== undefined) {
    const n = Math.round(Number(patch.sortOrder));
    if (!Number.isFinite(n)) throw new ApiError(400, 'Invalid sort order');
    add('sort_order', n);
  }
  if (patch.isActive !== undefined) {
    add('is_active', !!patch.isActive);
  }

  if (!sets.length) return mapFrameTemplateRow(existing[0]);

  vals.push(id);
  const rows = await db.query<FrameTemplateRow>(
    `UPDATE frame_templates SET ${sets.join(', ')} WHERE id = $${vals.length}
     RETURNING id, slug, name, description, overlay_image_url, thumbnail_url,
               default_bg_color, default_filter_preset, default_font_family, default_font_size,
               default_text_color, default_align, sort_order, is_active, ${TS('created_at')}`,
    vals,
  );
  if (oldOverlayToDelete) await deleteObjects([oldOverlayToDelete]);
  revalidatePath('/');
  revalidatePath('/booth');
  return mapFrameTemplateRow(rows[0]);
}

export async function deleteFrameTemplate(id: string) {
  if (!UUID_RE.test(id)) throw new ApiError(400, 'Invalid frame template ID');
  const rows = await (await getDb()).query<{ overlay_image_url: string; thumbnail_url: string | null }>(
    `DELETE FROM frame_templates WHERE id = $1 AND business_id IS NULL RETURNING overlay_image_url, thumbnail_url`,
    [id],
  );
  if (!rows[0]) throw new ApiError(404, 'Frame template not found');
  const keys = [rows[0].overlay_image_url, ...(rows[0].thumbnail_url ? [rows[0].thumbnail_url] : [])].filter(
    (k) => !/^https?:\/\//i.test(k) && !k.startsWith('/'),
  );
  if (keys.length) await deleteObjects(keys);
  revalidatePath('/');
  revalidatePath('/booth');
}

/* ============================================================================
 * MODULE 4: OPTIONAL ADMIN BUSINESS ABUSE MODERATION (SUSPEND / REACTIVATE)
 * ========================================================================== */

export async function setAdminBusinessStatus(id: string, status: 'ACTIVE' | 'SUSPENDED') {
  if (!UUID_RE.test(id)) throw new ApiError(400, 'Invalid business ID');
  const rows = await (await getDb()).query<{ id: string; slug: string; status: string }>(
    `UPDATE businesses SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, slug, status`,
    [status, id],
  );
  if (!rows[0]) throw new ApiError(404, 'Business not found');
  revalidatePath(`/kiosk/${rows[0].slug}`);
  return rows[0];
}
