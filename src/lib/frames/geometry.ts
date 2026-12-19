import { CANVAS_H, CANVAS_W } from '../ids';

/** Deterministic 2x4 geometry on the 1200x3200 base canvas (identical for every theme). */
export const W = CANVAS_W;
export const H = CANVAS_H;
export const SLOT_W = 520;
export const SLOT_H = 620;
export const SLOT_GAP_Y = 40;
export const TOP = 300;
export const LEFT_X = 60;
export const RIGHT_X = 620;
export const SLOT_ASPECT = SLOT_W / SLOT_H;
export const HEADER_CY = 150;
export const FOOTER_TOP = TOP + 4 * SLOT_H + 3 * SLOT_GAP_Y; // 2900

export type Side = 'LEFT' | 'RIGHT';
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FrameManifest {
  canvasW: number;
  canvasH: number;
  slotW: number;
  slotH: number;
  slotAspect: number;
  gapY: number;
  top: number;
  leftX: number;
  rightX: number;
  rows: number;
  mp4W: number;
  mp4H: number;
  isDualStrip: boolean;
  orientation: 'vertical' | 'landscape';
  sizeLabel: string;
  footerTop: number;
  slots: { side: Side; row: number; label: string; rect: Rect }[];
}

/** row: 0-based (classic 2×4 layout) */
export function slotRect(side: Side, row: number): Rect {
  return { x: side === 'LEFT' ? LEFT_X : RIGHT_X, y: TOP + row * (SLOT_H + SLOT_GAP_Y), w: SLOT_W, h: SLOT_H };
}

export const allSlots = (): { side: Side; row: number; rect: Rect }[] =>
  (['LEFT', 'RIGHT'] as Side[]).flatMap((side) => [0, 1, 2, 3].map((row) => ({ side, row, rect: slotRect(side, row) })));

function buildManifest(cfg: {
  canvasW: number;
  canvasH: number;
  slotW: number;
  slotH: number;
  gapY: number;
  top: number;
  leftX: number;
  rightX: number;
  rows: number;
  mp4W: number;
  mp4H: number;
  isDualStrip: boolean;
  orientation: 'vertical' | 'landscape';
  sizeLabel: string;
}): FrameManifest {
  const slots: { side: Side; row: number; label: string; rect: Rect }[] = [];
  for (const side of ['LEFT', 'RIGHT'] as Side[]) {
    for (let row = 0; row < cfg.rows; row++) {
      slots.push({
        side,
        row,
        label: `${side === 'LEFT' ? 'L' : 'R'}${row + 1}`,
        rect: {
          x: side === 'LEFT' ? cfg.leftX : cfg.rightX,
          y: cfg.top + row * (cfg.slotH + cfg.gapY),
          w: cfg.slotW,
          h: cfg.slotH,
        },
      });
    }
  }
  return {
    ...cfg,
    slotAspect: cfg.slotW / cfg.slotH,
    footerTop: cfg.top + cfg.rows * cfg.slotH + Math.max(0, cfg.rows - 1) * cfg.gapY,
    slots,
  };
}

export const FRAME_MANIFEST: FrameManifest = buildManifest({
  canvasW: W,
  canvasH: H,
  slotW: SLOT_W,
  slotH: SLOT_H,
  gapY: SLOT_GAP_Y,
  top: TOP,
  leftX: LEFT_X,
  rightX: RIGHT_X,
  rows: 4,
  mp4W: 720,
  mp4H: 1920,
  isDualStrip: false,
  orientation: 'vertical',
  sizeLabel: '2×4 Dual Strip · 1200×3200px',
});

/** Deterministic geometry manifests for the classic 2×4 strip and the 7 Studio Print layouts (A, B, C, D, F, J, L×2). */
export const LAYOUT_MANIFESTS: Record<string, FrameManifest> = {
  classic: FRAME_MANIFEST,
  // Layout A — 6×2 (Strip) 3 Pose: two 600×1800 strips side-by-side, thin top margin, tall bottom footer
  layout_a: buildManifest({
    canvasW: 1200,
    canvasH: 1800,
    slotW: 504,
    slotH: 442,
    gapY: 30,
    top: 52,
    leftX: 48,
    rightX: 648,
    rows: 3,
    mp4W: 720,
    mp4H: 1080,
    isDualStrip: true,
    orientation: 'vertical',
    sizeLabel: '6×2 Strip · 3 Pose',
  }),
  // Layout B — 6×2 (Strip) 3 Pose: centered with top header band & bottom footer band
  layout_b: buildManifest({
    canvasW: 1200,
    canvasH: 1800,
    slotW: 504,
    slotH: 420,
    gapY: 26,
    top: 224,
    leftX: 48,
    rightX: 648,
    rows: 3,
    mp4W: 720,
    mp4H: 1080,
    isDualStrip: true,
    orientation: 'vertical',
    sizeLabel: '6×2 Strip · 3 Pose',
  }),
  // Layout C — 6×2 (Strip) 4 Pose: thin top margin, tall bottom footer
  layout_c: buildManifest({
    canvasW: 1200,
    canvasH: 1800,
    slotW: 504,
    slotH: 330,
    gapY: 24,
    top: 52,
    leftX: 48,
    rightX: 648,
    rows: 4,
    mp4W: 720,
    mp4H: 1080,
    isDualStrip: true,
    orientation: 'vertical',
    sizeLabel: '6×2 Strip · 4 Pose',
  }),
  // Layout D — 6×2 (Strip) 4 Pose: centered with top header band & bottom footer band
  layout_d: buildManifest({
    canvasW: 1200,
    canvasH: 1800,
    slotW: 504,
    slotH: 328,
    gapY: 22,
    top: 210,
    leftX: 48,
    rightX: 648,
    rows: 4,
    mp4W: 720,
    mp4H: 1080,
    isDualStrip: true,
    orientation: 'vertical',
    sizeLabel: '6×2 Strip · 4 Pose',
  }),
  // Layout F — 6×4 (4R) 4 Pose: landscape 2×2 grid with bottom footer
  layout_f: buildManifest({
    canvasW: 1800,
    canvasH: 1200,
    slotW: 827,
    slotH: 446,
    gapY: 30,
    top: 56,
    leftX: 56,
    rightX: 917,
    rows: 2,
    mp4W: 1080,
    mp4H: 720,
    isDualStrip: false,
    orientation: 'landscape',
    sizeLabel: '6×4 (4R) · 4 Pose',
  }),
  // Layout J — 6×4 (4R) 2 Pose: landscape side-by-side with top header & bottom footer
  layout_j: buildManifest({
    canvasW: 1800,
    canvasH: 1200,
    slotW: 822,
    slotH: 590,
    gapY: 0,
    top: 290,
    leftX: 60,
    rightX: 918,
    rows: 1,
    mp4W: 1080,
    mp4H: 720,
    isDualStrip: false,
    orientation: 'landscape',
    sizeLabel: '6×4 (4R) · 2 Pose',
  }),
  // Layout L (2 Frames) — 6×4 (4R) 2 large side-by-side hero frames with minimal top/side borders & bottom footer
  layout_l_2: buildManifest({
    canvasW: 1800,
    canvasH: 1200,
    slotW: 838,
    slotH: 928,
    gapY: 0,
    top: 48,
    leftX: 48,
    rightX: 914,
    rows: 1,
    mp4W: 1080,
    mp4H: 720,
    isDualStrip: false,
    orientation: 'landscape',
    sizeLabel: '6×4 (4R) · 2 Frames',
  }),
};

export function getLayoutManifest(themeId: string): FrameManifest {
  return LAYOUT_MANIFESTS[themeId] ?? FRAME_MANIFEST;
}

export function getThemeSlotRect(themeId: string, side: Side, row: number): Rect {
  const m = getLayoutManifest(themeId);
  return { x: side === 'LEFT' ? m.leftX : m.rightX, y: m.top + row * (m.slotH + m.gapY), w: m.slotW, h: m.slotH };
}

/**
 * Centered cover-crop draw math shared between live viewfinder capture (P1 & P2)
 * and final 1200x3200 strip compositing so L1-L4 and R1-R4 never stretch or misalign.
 */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  mirror = false,
) {
  if (!sw || !sh || !dw || !dh) return;
  const targetRatio = dw / dh;
  const srcRatio = sw / sh;
  let cw = sw;
  let ch = sh;
  if (srcRatio > targetRatio) cw = sh * targetRatio;
  else ch = sw / targetRatio;
  const sx = (sw - cw) / 2;
  const sy = (sh - ch) / 2;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (mirror) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(src, sx, sy, cw, ch, 0, 0, dw, dh);
  } else {
    ctx.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
  }
  ctx.restore();
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
