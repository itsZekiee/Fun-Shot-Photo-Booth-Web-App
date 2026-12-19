// Frame / filter / typography ids shared by client and server (no browser or node-only imports here).
export const BUILTIN_THEME_IDS = ['torn_paper_bw', 'retro_35mm', 'pop_art', 'valentines', 'y2k_chrome'] as const;
export const STUDIO_LAYOUT_THEME_IDS = [
  'layout_a',
  'layout_b',
  'layout_c',
  'layout_d',
  'layout_f',
  'layout_j',
  'layout_l_2',
] as const;
export const THEME_IDS = [...BUILTIN_THEME_IDS, 'custom_upload', ...STUDIO_LAYOUT_THEME_IDS] as const;
export type BuiltinThemeId = (typeof BUILTIN_THEME_IDS)[number];
export type StudioLayoutThemeId = (typeof STUDIO_LAYOUT_THEME_IDS)[number];
export type ThemeId = (typeof THEME_IDS)[number];

export const FILTER_IDS = ['natural', 'bw_classic', 'bw_contrast', 'vibrant_pop', 'rosy_glow', 'cool_flash'] as const;
export type FilterId = (typeof FILTER_IDS)[number];

/** Normalizes legacy/DB filter aliases (e.g. 'none' -> 'natural', 'bw_high_contrast' -> 'bw_contrast'). */
export function normalizeFilterPreset(v: unknown, fallback: FilterId = 'natural'): FilterId {
  if (typeof v !== 'string') return fallback;
  if (v === 'none') return 'natural';
  if (v === 'bw_high_contrast') return 'bw_contrast';
  return (FILTER_IDS as readonly string[]).includes(v) ? (v as FilterId) : fallback;
}

export interface DynamicFrameTemplate {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  overlayImageUrl: string;
  overlayStorageKey?: string;
  thumbnailUrl: string | null;
  defaultBgColor: string;
  defaultFilterPreset: FilterId;
  defaultFontFamily: CustomFontFamily;
  defaultFontSize: number;
  defaultTextColor: string;
  defaultAlign: TextAlign;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
}

export const FILTER_LABELS: Record<FilterId, string> = {
  natural: 'Natural Color',
  bw_classic: 'Classic B&W',
  bw_contrast: 'High-Contrast B&W',
  vibrant_pop: 'Vibrant Pop',
  rosy_glow: 'Soft Rosy Glow',
  cool_flash: 'Cool Flash Tone',
};

/** CSS approximation used only when previewing a filter (the canvas engine is the source of truth). */
export const FILTER_CSS: Record<FilterId, string> = {
  natural: 'none',
  bw_classic: 'grayscale(1) contrast(1.1)',
  bw_contrast: 'grayscale(1) contrast(1.5) brightness(1.05)',
  vibrant_pop: 'saturate(1.6) contrast(1.15) brightness(1.04)',
  rosy_glow: 'sepia(0.25) saturate(1.2) hue-rotate(-12deg) brightness(1.08) contrast(0.95)',
  cool_flash: 'saturate(0.85) hue-rotate(12deg) brightness(1.1) contrast(1.15)',
};

export const CUSTOM_FONTS = [
  'Playfair Display',
  'Montserrat',
  'Courier Prime',
  'Poppins',
  'Space Mono',
  'Pacifico',
  'Inter',
] as const;
export type CustomFontFamily = (typeof CUSTOM_FONTS)[number];

export const TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export type TextAlign = (typeof TEXT_ALIGNS)[number];

export const CUSTOM_FRAME_MODES = ['cutout', 'border'] as const;
export type CustomFrameMode = (typeof CUSTOM_FRAME_MODES)[number];

export interface CustomTextConfig {
  header?: string;
  footer?: string;
  fontFamily?: CustomFontFamily;
  /** UI scale 24–72px, scaled proportionally onto the 1200×3200 canvas */
  fontSize?: number;
  textColor?: string;
  align?: TextAlign;
  /** Custom uploaded frame compositing mode: 'cutout' punches out opaque slots; 'border' renders behind slots */
  customFrameMode?: CustomFrameMode;
}

export const SESSION_STATUSES = [
  'DRAFT_P1_SHOOTING',
  'READY_TO_SHARE',
  'P2_IN_PROGRESS',
  'COMPLETED',
  'EXPIRED',
] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const FEEDBACK_TAGS = [
  'Pose-matching fun',
  'Love the frames',
  'Custom frame upload',
  'Smooth export',
  'Great with a long-distance friend',
  'Bug report',
] as const;

export const CANVAS_W = 1200;
export const CANVAS_H = 3200;
export const ROWS = 4;
/** Shots required per person for each studio layout theme (classic 2×4 themes default to 4). */
export const THEME_ROW_COUNTS: Record<string, number> = {
  layout_a: 3,
  layout_b: 3,
  layout_c: 4,
  layout_d: 4,
  layout_f: 2,
  layout_j: 1,
  layout_l_2: 1,
};
export function getThemeRowCount(themeId: string): number {
  return THEME_ROW_COUNTS[themeId] ?? ROWS;
}
export function isStudioLayoutTheme(themeId: string): themeId is StudioLayoutThemeId {
  return (STUDIO_LAYOUT_THEME_IDS as readonly string[]).includes(themeId);
}
export const MAX_TEXT_LEN = 60;
export const MIN_FONT_SIZE = 24;
export const MAX_FONT_SIZE = 72;
export const MIN_SNIPPET_SEC = 3;
export const MAX_SNIPPET_SEC = 30;
export const MAX_CUSTOM_FRAME_BYTES = 8 * 1024 * 1024;
export const MAX_BUSINESS_LOGO_BYTES = 2 * 1024 * 1024;

export const BUSINESS_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];

export const BUSINESS_TYPES = [
  'cafe',
  'bar_restaurant',
  'event_venue',
  'wedding',
  'retail_popup',
  'studio',
  'other',
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  cafe: 'Café / Coffee Shop',
  bar_restaurant: 'Bar / Restaurant',
  event_venue: 'Event / Party Venue',
  wedding: 'Wedding / Celebration',
  retail_popup: 'Retail / Pop-Up',
  studio: 'Photo Studio',
  other: 'Other Venue',
};

export const PRINTER_WIDTHS = [58, 80] as const;
export type PrinterWidthMm = (typeof PRINTER_WIDTHS)[number];

export const DITHER_MODES = ['atkinson', 'floyd_steinberg', 'threshold'] as const;
export type DitherMode = (typeof DITHER_MODES)[number];

export const KIOSK_CAPTURE_MODES = ['solo_4', 'duo_2x4'] as const;
export type KioskCaptureMode = (typeof KIOSK_CAPTURE_MODES)[number];

export const SESSION_MODES = ['REMOTE_DUO', 'KIOSK_IN_PERSON'] as const;
export type SessionMode = (typeof SESSION_MODES)[number];

export const RESERVED_BUSINESS_SLUGS = [
  'admin',
  'api',
  'gallery',
  'business',
  'kiosk',
  'b',
  'new',
  'login',
  'signup',
  'booth',
  'privacy',
  'terms',
  'studio-vault',
] as const;

export const BUSINESS_SLUG_RE = /^[a-z0-9][a-z0-9-]{2,31}$/;
