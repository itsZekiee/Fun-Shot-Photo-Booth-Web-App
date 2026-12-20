import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from './db';
import { ApiError } from './http';
import { hashToken, newSlug, newToken, randomId } from './crypto';
import { ALLOWED_FRAME_TYPES, ALLOWED_IMAGE_TYPES, deleteObjects, presignUpload, readUrl } from './storage';
import { normalizeEmail, sendBusinessMagicLinkEmail } from './email';
import { trackServerEvent } from './analytics';
import { authP1, DEFAULT_FILTER, lookupDynamicTemplate, sanitizeCustomTexts } from './booth';
import {
  BUILTIN_THEME_IDS,
  BUSINESS_SLUG_RE,
  BUSINESS_TYPES,
  CUSTOM_FONTS,
  DITHER_MODES,
  FILTER_IDS,
  KIOSK_CAPTURE_MODES,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  PRINTER_WIDTHS,
  RESERVED_BUSINESS_SLUGS,
  TEXT_ALIGNS,
  THEME_IDS,
  getThemeRowCount,
  isStudioLayoutTheme,
  normalizeFilterPreset,
  type BusinessStatus,
  type BusinessType,
  type CustomFontFamily,
  type DitherMode,
  type DynamicFrameTemplate,
  type FilterId,
  type KioskCaptureMode,
  type PrinterWidthMm,
  type TextAlign,
} from '../ids';

export const BUSINESS_COOKIE_NAME = 'fs_biz_session';
const MAGIC_LINK_TTL_MINUTES = 15;
const SESSION_TTL_DAYS = 30;
const SESSION_TTL_SEC = SESSION_TTL_DAYS * 24 * 60 * 60;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const TEMPLATE_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,62}$/;
const TS = (c: string) => {
  const alias = c.includes('.') ? c.split('.').pop()! : c;
  return `to_char(${c}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS ${alias}`;
};

export function isBusinessModeEnabled(): boolean {
  const raw = process.env.BUSINESS_MODE_ENABLED?.trim().toLowerCase();
  if (!raw) return true;
  return raw !== 'false' && raw !== '0' && raw !== 'off';
}

export function assertBusinessModeEnabled(): void {
  if (!isBusinessModeEnabled()) {
    throw new ApiError(404, 'Business mode is disabled.', 'BUSINESS_DISABLED');
  }
}

export function attachBusinessSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(BUSINESS_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
  return res;
}

export function clearBusinessSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(BUSINESS_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}

interface BusinessRow {
  id: string;
  slug: string;
  name: string;
  owner_email: string;
  business_type: string;
  website_url: string | null;
  status: BusinessStatus;
  logo_url: string | null;
  default_frame_template_id: string;
  default_filter_preset: string;
  default_header_text: string;
  default_footer_text: string;
  default_font_family: string;
  printer_width_mm: number;
  dither_mode: string;
  thermal_contrast: number;
  show_qr_on_receipt: boolean;
  auto_reset_sec: number;
  kiosk_capture_mode: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessProfile {
  id: string;
  slug: string;
  name: string;
  ownerEmail: string;
  businessType: BusinessType;
  websiteUrl: string | null;
  status: BusinessStatus;
  logoUrl: string | null;
  logoStorageKey: string | null;
  defaultFrameTemplateId: string;
  defaultFilterPreset: FilterId;
  defaultHeaderText: string;
  defaultFooterText: string;
  defaultFontFamily: CustomFontFamily;
  printerWidthMm: PrinterWidthMm;
  ditherMode: DitherMode;
  thermalContrast: number;
  showQrOnReceipt: boolean;
  autoResetSec: number;
  kioskCaptureMode: KioskCaptureMode;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const BUSINESS_COLS = `id, slug, name, owner_email, business_type, website_url, status, logo_url,
  default_frame_template_id, default_filter_preset, default_header_text, default_footer_text,
  default_font_family, printer_width_mm, dither_mode, thermal_contrast::float8 AS thermal_contrast,
  show_qr_on_receipt, auto_reset_sec, kiosk_capture_mode,
  ${TS('email_verified_at')}, ${TS('created_at')}, ${TS('updated_at')}`;

async function resolveAssetUrl(key: string | null): Promise<string | null> {
  if (!key) return null;
  if (/^https?:\/\//i.test(key) || key.startsWith('/')) return key;
  return readUrl(key, { publicAsset: true });
}

async function mapBusinessRow(r: BusinessRow): Promise<BusinessProfile> {
  const logoUrl = await resolveAssetUrl(r.logo_url);
  const businessType = (BUSINESS_TYPES as readonly string[]).includes(r.business_type)
    ? (r.business_type as BusinessType)
    : 'other';
  const defaultFontFamily = (CUSTOM_FONTS as readonly string[]).includes(r.default_font_family)
    ? (r.default_font_family as CustomFontFamily)
    : 'Playfair Display';
  const printerWidthMm: PrinterWidthMm = r.printer_width_mm === 80 ? 80 : 58;
  const ditherMode = (DITHER_MODES as readonly string[]).includes(r.dither_mode)
    ? (r.dither_mode as DitherMode)
    : 'atkinson';
  const kioskCaptureMode = (KIOSK_CAPTURE_MODES as readonly string[]).includes(r.kiosk_capture_mode)
    ? (r.kiosk_capture_mode as KioskCaptureMode)
    : 'duo_2x4';

  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    ownerEmail: r.owner_email,
    businessType,
    websiteUrl: r.website_url,
    status: r.status,
    logoUrl,
    logoStorageKey: r.logo_url,
    defaultFrameTemplateId: r.default_frame_template_id || 'torn_paper_bw',
    defaultFilterPreset: normalizeFilterPreset(r.default_filter_preset, 'natural'),
    defaultHeaderText: r.default_header_text ?? r.name,
    defaultFooterText: r.default_footer_text ?? '',
    defaultFontFamily,
    printerWidthMm,
    ditherMode,
    thermalContrast: Math.min(1.6, Math.max(0.6, Number(r.thermal_contrast) || 1.0)),
    showQrOnReceipt: r.show_qr_on_receipt !== false,
    autoResetSec: Math.min(120, Math.max(10, Number(r.auto_reset_sec) || 30)),
    kioskCaptureMode,
    emailVerifiedAt: r.email_verified_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function sanitizeSlug(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function sanitizeWebsiteUrl(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const normalized = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(normalized);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString().slice(0, 255);
  } catch {
    throw new ApiError(400, 'Please enter a valid website URL.');
  }
}

async function issueMagicLink(
  biz: { id: string; name: string; slug: string; owner_email: string },
  isSignup: boolean,
  originHint?: string | null,
) {
  const token = newToken();
  const tokenHash = hashToken(token);
  await (await getDb()).query(
    `INSERT INTO business_auth_tokens (business_id, token_hash, purpose, expires_at)
     VALUES ($1, $2, 'MAGIC_LINK', NOW() + INTERVAL '${MAGIC_LINK_TTL_MINUTES} minutes')`,
    [biz.id, tokenHash],
  );
  const emailRes = await sendBusinessMagicLinkEmail({
    to: biz.owner_email,
    businessName: biz.name,
    slug: biz.slug,
    token,
    isSignup,
    originHint,
  });
  const includeDevUrl = emailRes.provider === 'dev-log' && process.env.NODE_ENV !== 'production';
  return {
    sent: emailRes.sent,
    provider: emailRes.provider,
    ...(includeDevUrl ? { devVerifyUrl: emailRes.verifyUrl } : {}),
  };
}

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 32);
  return `scrypt:${salt.toString('hex')}:${derived.toString('hex')}`;
}

function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.startsWith('scrypt:')) return false;
  const parts = stored.split(':');
  if (parts.length !== 3) return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (!salt.length || !expected.length) return false;
  const derived = scryptSync(password, salt, expected.length);
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

async function mintBusinessSession(businessId: string): Promise<string> {
  const sessionToken = newToken();
  await (await getDb()).query(
    `INSERT INTO business_auth_tokens (business_id, token_hash, purpose, expires_at)
     VALUES ($1, $2, 'SESSION', NOW() + INTERVAL '${SESSION_TTL_DAYS} days')`,
    [businessId, hashToken(sessionToken)],
  );
  return sessionToken;
}

/* ============================================================================
 * SELF-SERVE SIGNUP, PASSWORDLESS MAGIC-LINK LOGIN, VERIFICATION & LOGOUT
 * ========================================================================== */

export async function signupBusiness(
  input: {
    name?: unknown;
    slug?: unknown;
    ownerEmail?: unknown;
    password?: unknown;
    businessType?: unknown;
    websiteUrl?: unknown;
  },
  originHint?: string | null,
) {
  assertBusinessModeEnabled();

  const name = String(input.name ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
  if (name.length < 2) throw new ApiError(400, 'Business name must be at least 2 characters.');

  const slug = sanitizeSlug(input.slug);
  if (!BUSINESS_SLUG_RE.test(slug)) {
    throw new ApiError(400, 'Kiosk slug must be 3–32 lowercase letters, numbers, or hyphens (starting with a letter or number).');
  }
  if ((RESERVED_BUSINESS_SLUGS as readonly string[]).includes(slug)) {
    throw new ApiError(409, `The slug "${slug}" is reserved. Please pick another kiosk slug.`, 'SLUG_RESERVED');
  }

  const ownerEmail = normalizeEmail(input.ownerEmail);
  if (!ownerEmail) throw new ApiError(400, 'Please enter a valid work email address.');

  let passwordHash: string | null = null;
  if (typeof input.password === 'string' && input.password.length > 0) {
    if (input.password.length < 8 || input.password.length > 128) {
      throw new ApiError(400, 'Password must be between 8 and 128 characters.');
    }
    passwordHash = hashPassword(input.password);
  }

  const businessType =
    typeof input.businessType === 'string' && (BUSINESS_TYPES as readonly string[]).includes(input.businessType)
      ? input.businessType
      : 'cafe';
  const websiteUrl = sanitizeWebsiteUrl(input.websiteUrl);
  const defaultHeader = name.toUpperCase().slice(0, 60);

  const db = await getDb();
  const existing = await db.query<{ slug: string; owner_email: string }>(
    `SELECT slug, owner_email FROM businesses WHERE slug = $1 OR owner_email = $2 LIMIT 1`,
    [slug, ownerEmail],
  );
  if (existing[0]) {
    if (existing[0].slug === slug) {
      throw new ApiError(409, `The kiosk slug "${slug}" is already taken.`, 'SLUG_TAKEN');
    }
    throw new ApiError(409, 'An account with this email already exists. Please sign in instead.', 'EMAIL_TAKEN');
  }

  const rows = await db.query<BusinessRow>(
    `INSERT INTO businesses (
       slug, name, owner_email, password_hash, business_type, website_url, status, default_header_text
     ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7)
     RETURNING ${BUSINESS_COLS}`,
    [slug, name, ownerEmail, passwordHash, businessType, websiteUrl, defaultHeader],
  );
  const biz = rows[0];

  let emailResult: { sent: boolean; provider: 'smtp' | 'resend' | 'dev-log'; devVerifyUrl?: string; emailWarning?: string };
  try {
    emailResult = await issueMagicLink(biz, true, originHint);
  } catch (err) {
    if (!passwordHash) {
      // Roll back newly created row so the owner isn't locked out by a stuck slug/email on delivery failure
      await db.query(`DELETE FROM businesses WHERE id = $1`, [biz.id]).catch(() => {});
      throw err;
    }
    emailResult = {
      sent: false,
      provider: 'resend',
      emailWarning: err instanceof Error ? err.message : 'Welcome email could not be delivered.',
    };
  }

  const sessionToken = passwordHash ? await mintBusinessSession(biz.id) : null;
  return {
    business: await mapBusinessRow(biz),
    sessionToken,
    ...emailResult,
  };
}

export async function loginBusinessWithPassword(emailRaw: unknown, passwordRaw: unknown) {
  assertBusinessModeEnabled();
  const email = normalizeEmail(emailRaw);
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';
  if (!email || !password) throw new ApiError(400, 'Please enter your email and password.');

  const rows = await (await getDb()).query<BusinessRow & { password_hash: string | null }>(
    `SELECT ${BUSINESS_COLS}, password_hash FROM businesses WHERE owner_email = $1 LIMIT 1`,
    [email],
  );
  const biz = rows[0];
  if (!biz || !verifyPassword(password, biz.password_hash)) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (biz.status !== 'ACTIVE') {
    throw new ApiError(403, 'This business account is currently suspended.', 'BUSINESS_SUSPENDED');
  }
  const sessionToken = await mintBusinessSession(biz.id);
  return {
    sessionToken,
    business: await mapBusinessRow(biz),
  };
}

export async function requestBusinessLogin(emailRaw: unknown, originHint?: string | null) {
  assertBusinessModeEnabled();
  const email = normalizeEmail(emailRaw);
  if (!email) throw new ApiError(400, 'Please enter a valid email address.');

  const rows = await (await getDb()).query<{ id: string; name: string; slug: string; owner_email: string; status: string }>(
    `SELECT id, name, slug, owner_email, status FROM businesses WHERE owner_email = $1 LIMIT 1`,
    [email],
  );
  const biz = rows[0];
  if (biz && biz.status === 'ACTIVE') {
    const emailRes = await issueMagicLink(biz, false, originHint);
    return {
      ok: true,
      message: 'If an active business account exists for that email, a sign-in magic link has been sent.',
      ...(emailRes.devVerifyUrl ? { devVerifyUrl: emailRes.devVerifyUrl } : {}),
    };
  }
  return {
    ok: true,
    message: 'If an active business account exists for that email, a sign-in magic link has been sent.',
  };
}

export async function verifyMagicLinkToken(rawToken: string | null | undefined) {
  assertBusinessModeEnabled();
  if (!rawToken || rawToken.length < 16 || rawToken.length > 200) {
    throw new ApiError(400, 'Invalid or missing magic link token.', 'INVALID_TOKEN');
  }

  const db = await getDb();
  const tokenHash = hashToken(rawToken);

  // Atomically consume single-use magic link
  const consumed = await db.query<{ business_id: string }>(
    `UPDATE business_auth_tokens
     SET consumed_at = NOW()
     WHERE token_hash = $1 AND purpose = 'MAGIC_LINK' AND consumed_at IS NULL AND expires_at > NOW()
     RETURNING business_id`,
    [tokenHash],
  );
  if (!consumed[0]) {
    throw new ApiError(401, 'This sign-in link has expired or has already been used. Request a fresh link.', 'TOKEN_INVALID_OR_USED');
  }

  const businessId = consumed[0].business_id;
  const bizRows = await db.query<BusinessRow>(
    `UPDATE businesses
     SET email_verified_at = COALESCE(email_verified_at, NOW()), updated_at = NOW()
     WHERE id = $1 AND status = 'ACTIVE'
     RETURNING ${BUSINESS_COLS}`,
    [businessId],
  );
  if (!bizRows[0]) {
    throw new ApiError(403, 'This business account is currently suspended.', 'BUSINESS_SUSPENDED');
  }

  const sessionToken = newToken();
  await db.query(
    `INSERT INTO business_auth_tokens (business_id, token_hash, purpose, expires_at)
     VALUES ($1, $2, 'SESSION', NOW() + INTERVAL '${SESSION_TTL_DAYS} days')`,
    [businessId, hashToken(sessionToken)],
  );

  return {
    sessionToken,
    business: await mapBusinessRow(bizRows[0]),
  };
}

export async function revokeBusinessSession(rawToken: string | null | undefined) {
  if (!rawToken || rawToken.length > 200) return;
  await (await getDb()).query(
    `DELETE FROM business_auth_tokens WHERE token_hash = $1 AND purpose = 'SESSION'`,
    [hashToken(rawToken)],
  );
}

export async function getBusinessBySessionToken(rawToken: string | null | undefined): Promise<BusinessProfile | null> {
  if (!isBusinessModeEnabled() || !rawToken || rawToken.length < 16 || rawToken.length > 200) return null;
  const rows = await (await getDb()).query<BusinessRow>(
    `SELECT b.id, b.slug, b.name, b.owner_email, b.business_type, b.website_url, b.status, b.logo_url,
            b.default_frame_template_id, b.default_filter_preset, b.default_header_text, b.default_footer_text,
            b.default_font_family, b.printer_width_mm, b.dither_mode, b.thermal_contrast::float8 AS thermal_contrast,
            b.show_qr_on_receipt, b.auto_reset_sec, b.kiosk_capture_mode,
            ${TS('b.email_verified_at')}, ${TS('b.created_at')}, ${TS('b.updated_at')}
     FROM business_auth_tokens t
     JOIN businesses b ON b.id = t.business_id
     WHERE t.token_hash = $1 AND t.purpose = 'SESSION' AND t.consumed_at IS NULL AND t.expires_at > NOW()
       AND b.status = 'ACTIVE'
     LIMIT 1`,
    [hashToken(rawToken)],
  );
  return rows[0] ? mapBusinessRow(rows[0]) : null;
}

export async function requireBusiness(req: NextRequest): Promise<BusinessProfile> {
  assertBusinessModeEnabled();
  const token = req.cookies.get(BUSINESS_COOKIE_NAME)?.value;
  const biz = await getBusinessBySessionToken(token);
  if (!biz) throw new ApiError(401, 'Please sign in to your Fun Shot Business account.', 'UNAUTHORIZED');
  return biz;
}

export async function getServerBusiness(): Promise<BusinessProfile | null> {
  if (!isBusinessModeEnabled()) return null;
  const store = await cookies();
  return getBusinessBySessionToken(store.get(BUSINESS_COOKIE_NAME)?.value);
}

/* ============================================================================
 * PROFILE, LOGO & SCOPED FRAME MANAGEMENT
 * ========================================================================== */

export async function presignBusinessLogo(biz: BusinessProfile, contentType = 'image/png') {
  const ext = contentType === 'image/webp' ? 'webp' : contentType === 'image/jpeg' ? 'jpg' : 'png';
  const key = `businesses/${biz.id}/logo-${randomId(8)}.${ext}`;
  return presignUpload(key, contentType, ALLOWED_IMAGE_TYPES);
}

export async function updateBusinessProfile(
  biz: BusinessProfile,
  patch: {
    name?: unknown;
    businessType?: unknown;
    websiteUrl?: unknown;
    logoStorageKey?: unknown;
    defaultFrameTemplateId?: unknown;
    defaultFilterPreset?: unknown;
    defaultHeaderText?: unknown;
    defaultFooterText?: unknown;
    defaultFontFamily?: unknown;
    printerWidthMm?: unknown;
    ditherMode?: unknown;
    thermalContrast?: unknown;
    showQrOnReceipt?: unknown;
    autoResetSec?: unknown;
    kioskCaptureMode?: unknown;
  },
): Promise<BusinessProfile> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  const add = (col: string, v: unknown) => {
    vals.push(v);
    sets.push(`${col} = $${vals.length}`);
  };

  if (patch.name !== undefined) {
    const name = String(patch.name).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
    if (name.length < 2) throw new ApiError(400, 'Business name must be at least 2 characters.');
    add('name', name);
  }
  if (patch.businessType !== undefined) {
    if (typeof patch.businessType !== 'string' || !(BUSINESS_TYPES as readonly string[]).includes(patch.businessType)) {
      throw new ApiError(400, 'Invalid business type.');
    }
    add('business_type', patch.businessType);
  }
  if (patch.websiteUrl !== undefined) {
    add('website_url', sanitizeWebsiteUrl(patch.websiteUrl));
  }

  let oldLogoToDelete: string | null = null;
  if (patch.logoStorageKey !== undefined) {
    if (patch.logoStorageKey === null || patch.logoStorageKey === '') {
      oldLogoToDelete = biz.logoStorageKey;
      add('logo_url', null);
    } else {
      const logoRe = new RegExp(`^businesses/${biz.id}/logo-[a-f0-9]{8}\\.(png|webp|jpg)$`);
      if (typeof patch.logoStorageKey !== 'string' || !logoRe.test(patch.logoStorageKey)) {
        throw new ApiError(400, 'Invalid logo storage key.');
      }
      if (biz.logoStorageKey && biz.logoStorageKey !== patch.logoStorageKey) oldLogoToDelete = biz.logoStorageKey;
      add('logo_url', patch.logoStorageKey);
    }
  }

  if (patch.defaultFrameTemplateId !== undefined) {
    const idStr = String(patch.defaultFrameTemplateId).trim();
    if (!(THEME_IDS as readonly string[]).includes(idStr)) {
      const dyn = await lookupDynamicTemplate(idStr, false, biz.id);
      if (!dyn) throw new ApiError(400, 'Unknown default frame template.');
    }
    add('default_frame_template_id', idStr);
  }
  if (patch.defaultFilterPreset !== undefined) {
    if (typeof patch.defaultFilterPreset !== 'string' || !(FILTER_IDS as readonly string[]).includes(patch.defaultFilterPreset)) {
      throw new ApiError(400, 'Unknown filter preset.');
    }
    add('default_filter_preset', patch.defaultFilterPreset);
  }
  if (patch.defaultHeaderText !== undefined) {
    add('default_header_text', String(patch.defaultHeaderText).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80));
  }
  if (patch.defaultFooterText !== undefined) {
    add('default_footer_text', String(patch.defaultFooterText).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80));
  }
  if (patch.defaultFontFamily !== undefined) {
    if (typeof patch.defaultFontFamily !== 'string' || !(CUSTOM_FONTS as readonly string[]).includes(patch.defaultFontFamily)) {
      throw new ApiError(400, 'Unsupported font family.');
    }
    add('default_font_family', patch.defaultFontFamily);
  }
  if (patch.printerWidthMm !== undefined) {
    const w = Number(patch.printerWidthMm);
    if (!(PRINTER_WIDTHS as readonly number[]).includes(w)) throw new ApiError(400, 'Printer width must be 58 or 80 mm.');
    add('printer_width_mm', w);
  }
  if (patch.ditherMode !== undefined) {
    if (typeof patch.ditherMode !== 'string' || !(DITHER_MODES as readonly string[]).includes(patch.ditherMode)) {
      throw new ApiError(400, 'Invalid dither mode.');
    }
    add('dither_mode', patch.ditherMode);
  }
  if (patch.thermalContrast !== undefined) {
    const c = Number(patch.thermalContrast);
    if (!Number.isFinite(c) || c < 0.6 || c > 1.6) throw new ApiError(400, 'Thermal contrast must be between 0.6 and 1.6.');
    add('thermal_contrast', Math.round(c * 100) / 100);
  }
  if (patch.showQrOnReceipt !== undefined) {
    add('show_qr_on_receipt', !!patch.showQrOnReceipt);
  }
  if (patch.autoResetSec !== undefined) {
    const s = Math.round(Number(patch.autoResetSec));
    if (!Number.isFinite(s) || s < 10 || s > 120) throw new ApiError(400, 'Auto-reset must be between 10 and 120 seconds.');
    add('auto_reset_sec', s);
  }
  if (patch.kioskCaptureMode !== undefined) {
    if (typeof patch.kioskCaptureMode !== 'string' || !(KIOSK_CAPTURE_MODES as readonly string[]).includes(patch.kioskCaptureMode)) {
      throw new ApiError(400, 'Invalid kiosk capture mode.');
    }
    add('kiosk_capture_mode', patch.kioskCaptureMode);
  }

  if (!sets.length) return biz;
  sets.push('updated_at = NOW()');
  vals.push(biz.id);

  const rows = await (await getDb()).query<BusinessRow>(
    `UPDATE businesses SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING ${BUSINESS_COLS}`,
    vals,
  );
  if (oldLogoToDelete) await deleteObjects([oldLogoToDelete]);
  revalidatePath(`/kiosk/${biz.slug}`);
  return mapBusinessRow(rows[0]);
}

interface FrameRow {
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

async function mapFrameRow(r: FrameRow): Promise<DynamicFrameTemplate> {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    overlayImageUrl: (await resolveAssetUrl(r.overlay_image_url)) ?? r.overlay_image_url,
    overlayStorageKey: r.overlay_image_url,
    thumbnailUrl: await resolveAssetUrl(r.thumbnail_url),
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
    createdAt: r.created_at,
  };
}

export async function listBusinessFrames(businessId: string, includeInactive = true): Promise<DynamicFrameTemplate[]> {
  const rows = await (await getDb()).query<FrameRow>(
    `SELECT id, slug, name, description, overlay_image_url, thumbnail_url,
            default_bg_color, default_filter_preset, default_font_family, default_font_size,
            default_text_color, default_align, sort_order, is_active, ${TS('created_at')}
     FROM frame_templates
     WHERE business_id = $1 ${includeInactive ? '' : 'AND is_active = TRUE'}
     ORDER BY sort_order ASC, created_at DESC`,
    [businessId],
  );
  return Promise.all(rows.map(mapFrameRow));
}

export async function presignBusinessFrame(biz: BusinessProfile, nameOrSlug: unknown, contentType = 'image/png') {
  const base = String(nameOrSlug ?? 'frame')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'frame';
  const ext = contentType === 'image/webp' ? 'webp' : 'png';
  const key = `frames/business/${biz.id}/${base}-${randomId(6)}.${ext}`;
  return presignUpload(key, contentType, ALLOWED_FRAME_TYPES);
}

export async function createBusinessFrame(
  biz: BusinessProfile,
  input: {
    name?: unknown;
    description?: unknown;
    overlayStorageKey?: unknown;
    defaultBgColor?: unknown;
    defaultFilterPreset?: unknown;
    defaultFontFamily?: unknown;
    defaultFontSize?: unknown;
    defaultTextColor?: unknown;
    defaultAlign?: unknown;
    isActive?: unknown;
  },
): Promise<DynamicFrameTemplate> {
  const name = String(input.name ?? '').trim().slice(0, 120);
  if (name.length < 2) throw new ApiError(400, 'Frame name must be at least 2 characters.');

  const keyRe = new RegExp(`^frames/business/${biz.id}/[a-z0-9][a-z0-9_-]{0,48}-[a-f0-9]{6}\\.(png|webp)$`);
  const overlayKey = String(input.overlayStorageKey ?? '').trim();
  if (!keyRe.test(overlayKey)) {
    throw new ApiError(400, 'Please upload a valid transparent PNG or WebP frame first.');
  }

  const rawSlug = `${biz.slug}_${name}`
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
  const slug = `${rawSlug}_${randomId(6)}`.slice(0, 63);
  if (!TEMPLATE_SLUG_RE.test(slug) || (BUILTIN_THEME_IDS as readonly string[]).includes(slug)) {
    throw new ApiError(400, 'Could not generate a valid frame slug.');
  }

  const description =
    typeof input.description === 'string' && input.description.trim() ? input.description.trim().slice(0, 255) : null;
  const defaultBgColor =
    typeof input.defaultBgColor === 'string' && HEX_COLOR_RE.test(input.defaultBgColor) ? input.defaultBgColor : '#111111';
  const defaultFilterPreset = normalizeFilterPreset(input.defaultFilterPreset, biz.defaultFilterPreset);
  const defaultFontFamily =
    typeof input.defaultFontFamily === 'string' && (CUSTOM_FONTS as readonly string[]).includes(input.defaultFontFamily)
      ? input.defaultFontFamily
      : biz.defaultFontFamily;
  const rawSize = Math.round(Number(input.defaultFontSize ?? 36));
  const defaultFontSize = Number.isFinite(rawSize) ? Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, rawSize)) : 36;
  const defaultTextColor =
    typeof input.defaultTextColor === 'string' && HEX_COLOR_RE.test(input.defaultTextColor) ? input.defaultTextColor : '#1A1A1A';
  const defaultAlign =
    typeof input.defaultAlign === 'string' && (TEXT_ALIGNS as readonly string[]).includes(input.defaultAlign)
      ? input.defaultAlign
      : 'center';
  const isActive = input.isActive === undefined ? true : !!input.isActive;

  const rows = await (await getDb()).query<FrameRow>(
    `INSERT INTO frame_templates (
       business_id, slug, name, description, overlay_image_url,
       default_bg_color, default_filter_preset, default_font_family, default_font_size,
       default_text_color, default_align, sort_order, is_active
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,100,$12)
     RETURNING id, slug, name, description, overlay_image_url, thumbnail_url,
               default_bg_color, default_filter_preset, default_font_family, default_font_size,
               default_text_color, default_align, sort_order, is_active, ${TS('created_at')}`,
    [
      biz.id,
      slug,
      name,
      description,
      overlayKey,
      defaultBgColor,
      defaultFilterPreset,
      defaultFontFamily,
      defaultFontSize,
      defaultTextColor,
      defaultAlign,
      isActive,
    ],
  );
  revalidatePath(`/kiosk/${biz.slug}`);
  return mapFrameRow(rows[0]);
}

export async function updateBusinessFrame(
  biz: BusinessProfile,
  frameId: string,
  patch: { name?: unknown; isActive?: unknown; defaultBgColor?: unknown; defaultFilterPreset?: unknown },
): Promise<DynamicFrameTemplate> {
  if (!UUID_RE.test(frameId)) throw new ApiError(400, 'Invalid frame ID.');
  const sets: string[] = [];
  const vals: unknown[] = [];
  const add = (col: string, v: unknown) => {
    vals.push(v);
    sets.push(`${col} = $${vals.length}`);
  };
  if (patch.name !== undefined) {
    const name = String(patch.name).trim().slice(0, 120);
    if (name.length < 2) throw new ApiError(400, 'Frame name must be at least 2 characters.');
    add('name', name);
  }
  if (patch.isActive !== undefined) add('is_active', !!patch.isActive);
  if (patch.defaultBgColor !== undefined && typeof patch.defaultBgColor === 'string' && HEX_COLOR_RE.test(patch.defaultBgColor)) {
    add('default_bg_color', patch.defaultBgColor);
  }
  if (patch.defaultFilterPreset !== undefined) {
    add('default_filter_preset', normalizeFilterPreset(patch.defaultFilterPreset, 'natural'));
  }
  if (!sets.length) throw new ApiError(400, 'No fields to update.');

  vals.push(frameId, biz.id);
  const rows = await (await getDb()).query<FrameRow>(
    `UPDATE frame_templates SET ${sets.join(', ')}
     WHERE id = $${vals.length - 1} AND business_id = $${vals.length}
     RETURNING id, slug, name, description, overlay_image_url, thumbnail_url,
               default_bg_color, default_filter_preset, default_font_family, default_font_size,
               default_text_color, default_align, sort_order, is_active, ${TS('created_at')}`,
    vals,
  );
  if (!rows[0]) throw new ApiError(404, 'Frame not found.');
  revalidatePath(`/kiosk/${biz.slug}`);
  return mapFrameRow(rows[0]);
}

export async function deleteBusinessFrame(biz: BusinessProfile, frameId: string) {
  if (!UUID_RE.test(frameId)) throw new ApiError(400, 'Invalid frame ID.');
  const db = await getDb();
  const rows = await db.query<{ slug: string; overlay_image_url: string; thumbnail_url: string | null }>(
    `DELETE FROM frame_templates WHERE id = $1 AND business_id = $2 RETURNING slug, overlay_image_url, thumbnail_url`,
    [frameId, biz.id],
  );
  if (!rows[0]) throw new ApiError(404, 'Frame not found.');
  const keys = [rows[0].overlay_image_url, ...(rows[0].thumbnail_url ? [rows[0].thumbnail_url] : [])].filter(
    (k) => !/^https?:\/\//i.test(k) && !k.startsWith('/'),
  );
  if (keys.length) await deleteObjects(keys);

  // If the deleted frame was the default, safely fall back to torn_paper_bw
  if (biz.defaultFrameTemplateId === rows[0].slug) {
    await db.query(`UPDATE businesses SET default_frame_template_id = 'torn_paper_bw', updated_at = NOW() WHERE id = $1`, [biz.id]);
  }
  revalidatePath(`/kiosk/${biz.slug}`);
}

/* ============================================================================
 * BUSINESS DASHBOARD SUMMARY STATS
 * ========================================================================== */

export interface BusinessStats {
  stripsToday: number;
  stripsLast7d: number;
  totalStrips: number;
  thermalPrints: number;
  topFrame: { id: string; count: number } | null;
}

export async function getBusinessStats(businessId: string): Promise<BusinessStats> {
  const db = await getDb();
  const [counts, topRows, printRows] = await Promise.all([
    db.query<{ today: number; last7d: number; total: number }>(
      `SELECT
         COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS today,
         COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS last7d,
         COUNT(*)::int AS total
       FROM booth_sessions
       WHERE business_id = $1`,
      [businessId],
    ),
    db.query<{ id: string; count: number }>(
      `SELECT frame_template_id AS id, COUNT(*)::int AS count
       FROM booth_sessions
       WHERE business_id = $1
       GROUP BY frame_template_id
       ORDER BY count DESC
       LIMIT 1`,
      [businessId],
    ),
    db.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n
       FROM analytics_events
       WHERE event_name = 'thermal_print_triggered'
         AND (metadata->>'businessId' = $1 OR meta->>'businessId' = $1)`,
      [businessId],
    ),
  ]);
  const c = counts[0] ?? { today: 0, last7d: 0, total: 0 };
  return {
    stripsToday: c.today,
    stripsLast7d: c.last7d,
    totalStrips: c.total,
    thermalPrints: printRows[0]?.n ?? 0,
    topFrame: topRows[0] ?? null,
  };
}

/* ============================================================================
 * PUBLIC IN-PERSON KIOSK CONFIG & SESSION LIFECYCLE
 * ========================================================================== */

export interface PublicKioskConfig {
  id: string;
  slug: string;
  name: string;
  businessType: BusinessType;
  logoUrl: string | null;
  defaultFrameTemplateId: string;
  defaultFilterPreset: FilterId;
  defaultHeaderText: string;
  defaultFooterText: string;
  defaultFontFamily: CustomFontFamily;
  printerWidthMm: PrinterWidthMm;
  ditherMode: DitherMode;
  thermalContrast: number;
  showQrOnReceipt: boolean;
  autoResetSec: number;
  kioskCaptureMode: KioskCaptureMode;
  frames: DynamicFrameTemplate[];
}

export async function getPublicKioskConfig(slugRaw: string): Promise<PublicKioskConfig | null> {
  if (!isBusinessModeEnabled()) return null;
  const slug = sanitizeSlug(slugRaw);
  if (!BUSINESS_SLUG_RE.test(slug)) return null;

  const rows = await (await getDb()).query<BusinessRow>(
    `SELECT ${BUSINESS_COLS} FROM businesses WHERE slug = $1 AND status = 'ACTIVE' LIMIT 1`,
    [slug],
  );
  if (!rows[0]) return null;
  const biz = await mapBusinessRow(rows[0]);
  const frames = await listBusinessFrames(biz.id, false);

  return {
    id: biz.id,
    slug: biz.slug,
    name: biz.name,
    businessType: biz.businessType,
    logoUrl: biz.logoUrl,
    defaultFrameTemplateId: biz.defaultFrameTemplateId,
    defaultFilterPreset: biz.defaultFilterPreset,
    defaultHeaderText: biz.defaultHeaderText,
    defaultFooterText: biz.defaultFooterText,
    defaultFontFamily: biz.defaultFontFamily,
    printerWidthMm: biz.printerWidthMm,
    ditherMode: biz.ditherMode,
    thermalContrast: biz.thermalContrast,
    showQrOnReceipt: biz.showQrOnReceipt,
    autoResetSec: biz.autoResetSec,
    kioskCaptureMode: biz.kioskCaptureMode,
    frames,
  };
}

export async function createKioskSession(
  slugRaw: string,
  opts: { frameTemplateId?: unknown; filterPreset?: unknown } = {},
) {
  assertBusinessModeEnabled();
  const kiosk = await getPublicKioskConfig(slugRaw);
  if (!kiosk) throw new ApiError(404, 'Kiosk not found or inactive.', 'KIOSK_NOT_FOUND');

  let frame = kiosk.defaultFrameTemplateId || 'torn_paper_bw';
  let dynTpl: DynamicFrameTemplate | null = null;
  const candidate = typeof opts.frameTemplateId === 'string' && opts.frameTemplateId.trim() ? opts.frameTemplateId.trim() : frame;

  if ((THEME_IDS as readonly string[]).includes(candidate)) {
    frame = candidate;
  } else {
    dynTpl = await lookupDynamicTemplate(candidate, false, kiosk.id);
    if (dynTpl) frame = dynTpl.slug;
    else frame = 'torn_paper_bw';
  }

  const filter =
    typeof opts.filterPreset === 'string' && (FILTER_IDS as readonly string[]).includes(opts.filterPreset)
      ? opts.filterPreset
      : (dynTpl?.defaultFilterPreset ?? kiosk.defaultFilterPreset ?? DEFAULT_FILTER[frame] ?? 'natural');

  const bgColor = dynTpl?.defaultBgColor ?? (isStudioLayoutTheme(frame) ? '#0D0D0D' : '#111111');
  const texts = sanitizeCustomTexts({
    header: kiosk.defaultHeaderText || kiosk.name,
    footer: kiosk.defaultFooterText || '',
    fontFamily: dynTpl?.defaultFontFamily ?? kiosk.defaultFontFamily,
    fontSize: dynTpl?.defaultFontSize ?? 36,
    textColor: dynTpl?.defaultTextColor ?? '#1A1A1A',
    align: dynTpl?.defaultAlign ?? 'center',
  });

  const token = newToken();
  const db = await getDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    const shareSlug = newSlug();
    try {
      const rows = await db.query<{ id: string }>(
        `INSERT INTO booth_sessions (
           share_slug, p1_token_hash, business_id, mode,
           frame_template_id, frame_bg_color, filter_preset, custom_texts, show_date_stamp
         ) VALUES ($1,$2,$3,'KIOSK_IN_PERSON',$4,$5,$6,$7::jsonb,TRUE)
         RETURNING id`,
        [shareSlug, hashToken(token), kiosk.id, frame, bgColor, filter, JSON.stringify(texts)],
      );
      void trackServerEvent(
        'kiosk_session_created',
        { themeId: frame, filterPreset: filter, businessId: kiosk.id, captureMode: kiosk.kioskCaptureMode },
        rows[0].id,
      );
      return {
        sessionId: rows[0].id,
        p1Token: token,
        shareSlug,
        frameTemplateId: frame,
        filterPreset: filter,
      };
    } catch (e: any) {
      if (e?.code !== '23505') throw e;
    }
  }
  throw new ApiError(500, 'Could not start kiosk session.');
}

export async function completeKioskSession(
  slugRaw: string,
  sessionId: string,
  token: string | null,
  captureMode?: unknown,
) {
  assertBusinessModeEnabled();
  const kiosk = await getPublicKioskConfig(slugRaw);
  if (!kiosk) throw new ApiError(404, 'Kiosk not found or inactive.', 'KIOSK_NOT_FOUND');

  const s = await authP1(sessionId, token);
  if (s.mode !== 'KIOSK_IN_PERSON' || s.business_id !== kiosk.id) {
    throw new ApiError(403, 'Session does not belong to this kiosk.', 'FORBIDDEN');
  }
  if (s.status === 'COMPLETED') {
    return { status: 'COMPLETED' as const, shareSlug: s.share_slug };
  }

  const db = await getDb();
  const required = getThemeRowCount(s.frame_template_id);
  const mode: KioskCaptureMode =
    captureMode === 'solo_4' || captureMode === 'duo_2x4' ? captureMode : kiosk.kioskCaptureMode;

  const leftFrames = await db.query<{ row_index: number; image_url: string }>(
    `SELECT row_index, image_url FROM booth_frames WHERE session_id = $1 AND side = 'LEFT' ORDER BY row_index`,
    [s.id],
  );
  if (leftFrames.length < required) {
    throw new ApiError(409, `Capture all ${required} photo${required === 1 ? '' : 's'} first.`, 'INCOMPLETE');
  }

  const rightFrames = await db.query<{ row_index: number; image_url: string }>(
    `SELECT row_index, image_url FROM booth_frames WHERE session_id = $1 AND side = 'RIGHT' ORDER BY row_index`,
    [s.id],
  );

  if (mode === 'solo_4') {
    // Mirror solo_4 shots into RIGHT slots so /b/{shareSlug} renders a crisp twin strip ready for printing/downloading
    for (const lf of leftFrames) {
      if (!rightFrames.some((rf) => rf.row_index === lf.row_index)) {
        await db.query(
          `INSERT INTO booth_frames (session_id, side, row_index, image_url)
           VALUES ($1, 'RIGHT', $2, $3)
           ON CONFLICT (session_id, side, row_index) DO NOTHING`,
          [s.id, lf.row_index, lf.image_url],
        );
      }
    }
  } else if (rightFrames.length < required) {
    throw new ApiError(409, `Capture all ${required} right-column shot${required === 1 ? '' : 's'} first.`, 'INCOMPLETE');
  }

  await db.query(
    `UPDATE booth_sessions
     SET status = 'COMPLETED',
         p1_completed_at = COALESCE(p1_completed_at, NOW()),
         p2_completed_at = COALESCE(p2_completed_at, NOW())
     WHERE id = $1`,
    [s.id],
  );

  void trackServerEvent(
    'kiosk_session_completed',
    { themeId: s.frame_template_id, businessId: kiosk.id, captureMode: mode },
    s.id,
  );

  return { status: 'COMPLETED' as const, shareSlug: s.share_slug };
}
