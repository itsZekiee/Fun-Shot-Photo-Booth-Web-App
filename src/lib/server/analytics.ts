import { getDb } from './db';

export const ANALYTICS_EVENTS = [
  'session_created',
  'p1_column_locked',
  'invite_email_sent',
  'p2_completed',
  'strip_exported',
  'feedback_submitted',
  'gallery_opted_in',
  'kiosk_session_created',
  'kiosk_session_completed',
  'thermal_print_triggered',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

const ALLOWED_META_KEYS = new Set([
  'themeId',
  'filterPreset',
  'format',
  'hasSong',
  'rating',
  'provider',
  'businessId',
  'widthMm',
  'ditherMode',
  'method',
  'captureMode',
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Records strictly non-PII lifecycle analytics events (never stores emails, IPs, names, or URLs).
 * Never throws so analytics never disrupts user workflows.
 */
export async function trackServerEvent(
  eventName: AnalyticsEventName,
  rawMeta: Record<string, unknown> = {},
  sessionId?: string | null,
) {
  const safeMeta: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(rawMeta)) {
    if (!ALLOWED_META_KEYS.has(k)) continue;
    if (typeof v === 'string') safeMeta[k] = v.slice(0, 64);
    else if (typeof v === 'number' && Number.isFinite(v)) safeMeta[k] = v;
    else if (typeof v === 'boolean') safeMeta[k] = v;
  }
  const safeSessionId = sessionId && UUID_RE.test(sessionId) ? sessionId : null;
  const payload = JSON.stringify(safeMeta);
  try {
    await (await getDb()).query(
      `INSERT INTO analytics_events (event_name, session_id, metadata, meta) VALUES ($1, $2, $3::jsonb, $3::jsonb)`,
      [eventName, safeSessionId, payload],
    );
  } catch (e) {
    console.warn('[analytics] skipped event', eventName, e);
  }
}
