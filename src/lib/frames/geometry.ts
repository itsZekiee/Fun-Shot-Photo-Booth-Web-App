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
  slots: { side: Side; row: number; label: string; rect: Rect }[];
}

/** row: 0-based */
export function slotRect(side: Side, row: number): Rect {
  return { x: side === 'LEFT' ? LEFT_X : RIGHT_X, y: TOP + row * (SLOT_H + SLOT_GAP_Y), w: SLOT_W, h: SLOT_H };
}

export const allSlots = (): { side: Side; row: number; rect: Rect }[] =>
  (['LEFT', 'RIGHT'] as Side[]).flatMap((side) => [0, 1, 2, 3].map((row) => ({ side, row, rect: slotRect(side, row) })));

export const FRAME_MANIFEST: FrameManifest = {
  canvasW: W,
  canvasH: H,
  slotW: SLOT_W,
  slotH: SLOT_H,
  slotAspect: SLOT_ASPECT,
  gapY: SLOT_GAP_Y,
  top: TOP,
  leftX: LEFT_X,
  rightX: RIGHT_X,
  slots: allSlots().map((s) => ({ ...s, label: `${s.side === 'LEFT' ? 'L' : 'R'}${s.row + 1}` })),
};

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
