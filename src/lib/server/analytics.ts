import { getDb } from './db';

export const ANALYTICS_EVENTS = [
  'session_created',
  'p1_column_locked',
  'invite_email_sent',
  'p2_completed',
  'strip_exported',
  'feedback_submitted',
  'gallery_opted_in',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

const ALLOWED_META_KEYS = new Set(['themeId', 'filterPreset', 'format', 'hasSong', 'rating', 'provider']);

/**
 * Records strictly non-PII lifecycle analytics events (never stores emails, IPs, names, or URLs).
 * Never throws so analytics never disrupts user workflows.
 */
export async function trackServerEvent(eventName: AnalyticsEventName, rawMeta: Record<string, unknown> = {}) {
  const safeMeta: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(rawMeta)) {
    if (!ALLOWED_META_KEYS.has(k)) continue;
    if (typeof v === 'string') safeMeta[k] = v.slice(0, 64);
    else if (typeof v === 'number' && Number.isFinite(v)) safeMeta[k] = v;
    else if (typeof v === 'boolean') safeMeta[k] = v;
  }
  try {
    await (await getDb()).query(
      `INSERT INTO analytics_events (event_name, meta) VALUES ($1, $2::jsonb)`,
      [eventName, JSON.stringify(safeMeta)],
    );
  } catch (e) {
    console.warn('[analytics] skipped event', eventName, e);
  }
}
