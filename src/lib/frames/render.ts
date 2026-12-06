import type { CustomFontFamily, CustomFrameMode, FilterId, TextAlign, ThemeId } from '../ids';
import { H, SLOT_H, SLOT_W, W, allSlots, drawImageCover, mulberry32, slotRect, type Side } from './geometry';
import { applyFilter } from './filters';
import { resolveCanvasFontFamily } from './text';
import { getTheme } from './themes';

/** Anything drawImage() accepts: <img>, <canvas>, ImageBitmap... */
export type PhotoSource = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

export interface StripState {
  themeId: ThemeId | string;
  filter: FilterId;
  left: (PhotoSource | null)[];
  right: (PhotoSource | null)[];
  header: string;
  footer: string;
  showDateStamp: boolean;
  date: Date;
  songTitle?: string | null;
  /** Custom typography overrides (persist in booth_sessions.custom_texts) */
  fontFamily?: CustomFontFamily;
  fontSize?: number;
  textColor?: string;
  align?: TextAlign;
  /** Custom uploaded PNG/WebP frame & compositing mode */
  customFrameImage?: PhotoSource | null;
  customFrameMode?: CustomFrameMode;
  frameBgColor?: string;
  /** Editor/customizer previews only */
  showSlotLabels?: boolean;
  showAlignmentGuides?: boolean;
}

const hash = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function dims(src: PhotoSource) {
  const a = src as any;
  return { w: a.naturalWidth || a.width, h: a.naturalHeight || a.height };
}

const FONT_SPECS: Record<CustomFontFamily, string[]> = {
  'Playfair Display': ['400 48px "Playfair Display"', '600 48px "Playfair Display"', 'italic 600 48px "Playfair Display"'],
  Montserrat: ['700 48px "Montserrat"'],
  'Courier Prime': ['400 48px "Courier Prime"', '700 48px "Courier Prime"'],
  Poppins: ['600 48px "Poppins"', '800 48px "Poppins"'],
  'Space Mono': ['400 48px "Space Mono"', '700 48px "Space Mono"'],
  Pacifico: ['400 48px "Pacifico"'],
  Inter: ['400 48px "Inter"', '600 48px "Inter"', '700 48px "Inter"'],
};

/** Fonts must be resident before rendering (canvas will not wait for @font-face). */
export async function loadThemeFonts(themeId: string, customFont?: CustomFontFamily) {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = getTheme(themeId);
  const rawSpecs = [...t.fonts, ...(customFont ? (FONT_SPECS[customFont] ?? []) : [])];
  const resolvedSpecs = rawSpecs.map((spec) =>
    spec.replace(/"([^"]+)"/, (_m, name: string) => resolveCanvasFontFamily(name)),
  );
  await Promise.all(resolvedSpecs.map((f) => document.fonts.load(f, 'Aa Bb 0123 &!').catch(() => [])));
}

/* ----------------------------- cached static layers (deterministic, seeded) */
const layerCache = new Map<string, HTMLCanvasElement>();

function staticLayer(kind: 'bg' | 'overlay', themeId: string, scale: number, bgColor?: string) {
  const key = `${kind}|${themeId}|${scale}|${themeId === 'custom_upload' ? (bgColor ?? '#111111') : ''}`;
  let c = layerCache.get(key);
  if (c) return c;
  c = makeCanvas(W * scale, H * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(c.width / W, c.height / H);
  const theme = getTheme(themeId);
  const rnd = mulberry32(hash(`${theme.id}:${kind}`));
  if (kind === 'bg') theme.drawBackground(ctx, rnd, bgColor);
  else theme.drawOverlay(ctx, rnd);
  if (layerCache.size > 48) layerCache.delete(layerCache.keys().next().value!);
  layerCache.set(key, c);
  return c;
}

/* ----------------------------- custom frame auto-cutout cache */
const customOverlayCache = new WeakMap<object, Map<number, { canvas: HTMLCanvasElement; autoCut: boolean }>>();

/**
 * Prepares a user-uploaded custom frame image for Layer 3 ('cutout' mode).
 * If the uploaded image has transparent cutouts in the 8 photo slots, keeps it as-is.
 * If the uploaded image is opaque across the 8 photo slots (e.g. a full-bleed poster/wallpaper),
 * automatically punches out the 8 slot rectangles via `destination-out` so captured photos
 * are ALWAYS visible inside L1–L4 and R1–R4.
 */
function processedCustomOverlay(src: PhotoSource, scale: number): { canvas: HTMLCanvasElement; autoCut: boolean } {
  let m = customOverlayCache.get(src);
  if (!m) customOverlayCache.set(src, (m = new Map()));
  const hit = m.get(scale);
  if (hit) return hit;

  const cw = Math.round(W * scale);
  const ch = Math.round(H * scale);
  const kx = cw / W;
  const ky = ch / H;

  const c = makeCanvas(cw, ch);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const { w, h } = dims(src);
  drawImageCover(ctx, src, w, h, 0, 0, cw, ch, false);

  // Sample interior alpha across the 8 photo slots (inset 12% so thin rim borders don't skew detection)
  let opaqueSamples = 0;
  let totalSamples = 0;
  try {
    for (const { rect } of allSlots()) {
      const x0 = Math.round((rect.x + rect.w * 0.12) * kx);
      const y0 = Math.round((rect.y + rect.h * 0.12) * ky);
      const rw = Math.max(1, Math.round(rect.w * 0.76 * kx));
      const rh = Math.max(1, Math.round(rect.h * 0.76 * ky));
      const data = ctx.getImageData(x0, y0, rw, rh).data;
      const step = Math.max(4, Math.floor(data.length / 4 / 120)) * 4;
      for (let i = 3; i < data.length; i += step) {
        totalSamples++;
        if (data[i] > 200) opaqueSamples++;
      }
    }
  } catch {
    // If pixel inspection is unavailable, punch out slots defensively so photos are never hidden
    opaqueSamples = 1;
    totalSamples = 1;
  }

  const autoCut = totalSamples > 0 && opaqueSamples / totalSamples > 0.65;
  if (autoCut) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (const { rect } of allSlots()) {
      ctx.fillRect(rect.x * kx, rect.y * ky, rect.w * kx, rect.h * ky);
    }
    ctx.restore();

    // Subtle crisp frame rim around each punched cutout so slots pop cleanly against busy artwork
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(2, 6 * kx);
    for (const { rect } of allSlots()) {
      ctx.strokeRect(rect.x * kx, rect.y * ky, rect.w * kx, rect.h * ky);
    }
    ctx.restore();
  }

  const entry = { canvas: c, autoCut };
  m.set(scale, entry);
  return entry;
}

/* ----------------------------- filtered, cover-fitted photo slots */
const slotCache = new WeakMap<object, Map<string, HTMLCanvasElement>>();

function filteredSlot(src: PhotoSource, filter: FilterId, scale: number, seed: number) {
  const key = `${filter}|${scale}|${seed}`;
  let m = slotCache.get(src);
  if (!m) slotCache.set(src, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const c = makeCanvas(SLOT_W * scale, SLOT_H * scale);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const { w, h } = dims(src);
  drawImageCover(ctx, src, w, h, 0, 0, c.width, c.height, false);
  applyFilter(ctx, c.width, c.height, filter, seed);
  m.set(key, c);
  return c;
}

/**
 * 4-layer deterministic render (1200 × 3200 base):
 *  1. Base Background / Border Canvas (theme bg OR custom bg / border-mode artwork)
 *  2. 8 Photo Slots (L1–L4 & R1–R4), each strictly clipped via ctx.clip() to its slot rect
 *  3. Frame Overlay (built-in decorations around cutouts, OR custom PNG with automatic slot cutout)
 *  4. Auto-fitted custom text & date stamp
 */
export function renderStrip(canvas: HTMLCanvasElement, s: StripState, scale = 1) {
  const theme = getTheme(s.themeId);
  const mode: CustomFrameMode = s.customFrameMode ?? 'cutout';
  const cw = Math.round(W * scale);
  const ch = Math.round(H * scale);
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  const kx = cw / W;
  const ky = ch / H;

  // 1 — Base Background / Border Canvas
  ctx.drawImage(staticLayer('bg', theme.id, scale, s.frameBgColor), 0, 0, cw, ch);
  if (theme.id === 'custom_upload' && mode === 'border' && s.customFrameImage) {
    const { w, h } = dims(s.customFrameImage);
    drawImageCover(ctx, s.customFrameImage, w, h, 0, 0, cw, ch, false);
  }

  // 2 — 8 Photo Slots (strictly clipped to each slot rect so photos are always visible & crisp)
  allSlots().forEach(({ side, row, rect }, i) => {
    const sx = rect.x * kx;
    const sy = rect.y * ky;
    const sw = rect.w * kx;
    const sh = rect.h * ky;
    const src = (side === 'LEFT' ? s.left : s.right)[row];

    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, sy, sw, sh);
    ctx.clip();

    if (src) {
      ctx.drawImage(filteredSlot(src, s.filter, scale, i + 1), sx, sy, sw, sh);
    } else {
      ctx.scale(kx, ky);
      theme.drawUnshot(ctx, rect, mulberry32(i + 1), s.frameBgColor);
      if (s.showSlotLabels) {
        ctx.fillStyle = theme.unshotLabel;
        ctx.font = '700 44px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${side === 'LEFT' ? 'L' : 'R'}${row + 1}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
      }
    }
    ctx.restore();
  });

  // 3 — Frame Overlay (never obscures the interior of L1–L4 / R1–R4)
  if (theme.id === 'custom_upload') {
    if (s.customFrameImage && mode === 'cutout') {
      const { canvas: overlayCanvas } = processedCustomOverlay(s.customFrameImage, scale);
      ctx.drawImage(overlayCanvas, 0, 0, cw, ch);
    } else {
      // Border mode or custom upload without an image yet: crisp border mat around all 8 windows
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = Math.max(2, 7 * kx);
      for (const { rect } of allSlots()) {
        ctx.strokeRect(rect.x * kx, rect.y * ky, rect.w * kx, rect.h * ky);
      }
      ctx.restore();
    }
  } else {
    ctx.drawImage(staticLayer('overlay', theme.id, scale), 0, 0, cw, ch);
  }

  // Optional 8-slot alignment guides
  if (s.showAlignmentGuides) {
    ctx.save();
    ctx.scale(kx, ky);
    ctx.strokeStyle = 'rgba(255,59,107,0.85)';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    for (const { side, row, rect } of allSlots()) {
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.fillStyle = 'rgba(255,59,107,0.9)';
      ctx.fillRect(rect.x + 10, rect.y + 10, 74, 42);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 26px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${side === 'LEFT' ? 'L' : 'R'}${row + 1}`, rect.x + 47, rect.y + 32);
    }
    ctx.restore();
  }

  // 4 — Auto-fitted custom text + date stamp
  ctx.save();
  ctx.scale(kx, ky);
  theme.drawText(ctx, {
    header: s.header,
    footer: s.footer,
    dateText: s.showDateStamp ? theme.dateFormat(s.date) : null,
    songTitle: s.songTitle ?? null,
    date: s.date,
    fontFamily: s.fontFamily,
    fontSize: s.fontSize,
    textColor: s.textColor,
    align: s.align,
  });
  ctx.restore();
  return canvas;
}

/**
 * Renders the Layer 2 (z-20, pointer-events-none) active-slot cutout slice from the 1200×3200 overlay.
 * Guaranteed transparent inside the slot interior so live camera feeds are NEVER covered by custom artwork.
 */
export function renderSlotOverlaySlice(
  canvas: HTMLCanvasElement,
  themeId: string,
  side: Side,
  row: number,
  customFrameImage?: PhotoSource | null,
  customFrameMode: CustomFrameMode = 'cutout',
) {
  const rect = slotRect(side, row);
  const scale = 0.5;
  const dw = Math.round(rect.w * scale);
  const dh = Math.round(rect.h * scale);
  if (canvas.width !== dw) canvas.width = dw;
  if (canvas.height !== dh) canvas.height = dh;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, dw, dh);

  if (getTheme(themeId).id === 'custom_upload') {
    if (!customFrameImage || customFrameMode === 'border') {
      // Only draw a delicate outer border keyline; keep interior 100% clear for the webcam
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, dw - 3, dh - 3);
      return;
    }
    const { canvas: overlay } = processedCustomOverlay(customFrameImage, scale);
    ctx.drawImage(overlay, rect.x * scale, rect.y * scale, rect.w * scale, rect.h * scale, 0, 0, dw, dh);
    return;
  }

  const overlay = staticLayer('overlay', themeId, scale);
  ctx.drawImage(overlay, rect.x * scale, rect.y * scale, rect.w * scale, rect.h * scale, 0, 0, dw, dh);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg' | 'image/webp', quality = 0.92) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas export failed'))), type, quality),
  );
}

export type { Side };
