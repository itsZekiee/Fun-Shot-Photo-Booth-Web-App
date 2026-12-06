import { H, W, type Rect } from './geometry';

export type Ctx = CanvasRenderingContext2D;
export type Rnd = () => number;

export function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function speckles(ctx: Ctx, rnd: Rnd, n: number, colors: string[], minS: number, maxS: number, area: Rect = { x: 0, y: 0, w: W, h: H }) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const s = minS + rnd() * (maxS - minS);
    ctx.fillRect(area.x + rnd() * area.w, area.y + rnd() * area.h, s, s);
  }
}

/** Closed polygon with irregular "deckled" (torn) edges. */
export function deckledPath(rnd: Rnd, inset: number, amp: number, step: number): Path2D {
  const p = new Path2D();
  const jit = () => (rnd() - 0.5) * 2 * amp + (rnd() < 0.06 ? (rnd() - 0.5) * amp * 3 : 0);
  p.moveTo(inset, inset + jit());
  for (let x = inset; x <= W - inset; x += step) p.lineTo(x, inset + jit());
  for (let y = inset; y <= H - inset; y += step) p.lineTo(W - inset + jit(), y);
  for (let x = W - inset; x >= inset; x -= step) p.lineTo(x, H - inset + jit());
  for (let y = H - inset; y >= inset; y -= step) p.lineTo(inset + jit(), y);
  p.closePath();
  return p;
}

export function star(ctx: Ctx, cx: number, cy: number, spikes: number, outer: number, inner: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (Math.PI * i) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** 4-point concave sparkle. */
export function sparkle(ctx: Ctx, cx: number, cy: number, r: number) {
  const k = r * 0.14;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + k, cy - k, cx + r, cy);
  ctx.quadraticCurveTo(cx + k, cy + k, cx, cy + r);
  ctx.quadraticCurveTo(cx - k, cy + k, cx - r, cy);
  ctx.quadraticCurveTo(cx - k, cy - k, cx, cy - r);
  ctx.closePath();
}

const HEART = [
  '.##...##.',
  '####.####',
  '#########',
  '#########',
  '.#######.',
  '..#####..',
  '...###...',
  '....#....',
];

/** Pixel-art heart sticker (9x8 cells). Drawn with a dark outline and a highlight pixel. */
export function pixelHeart(ctx: Ctx, cx: number, cy: number, cell: number, fill: string, outline: string, rot = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const ox = (-9 * cell) / 2;
  const oy = (-8 * cell) / 2;
  const paint = (color: string, dx: number, dy: number) => {
    ctx.fillStyle = color;
    HEART.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === '#') ctx.fillRect(ox + x * cell + dx, oy + y * cell + dy, cell + 0.5, cell + 0.5);
      }),
    );
  };
  if (outline) {
    for (const [dx, dy] of [[-cell, 0], [cell, 0], [0, -cell], [0, cell], [-cell, -cell], [cell, cell], [-cell, cell], [cell, -cell]]) paint(outline, dx, dy);
  }
  paint(fill, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(ox + cell, oy + cell, cell, cell);
  ctx.fillRect(ox + cell * 2, oy + cell * 0.2 + cell * 0.8, cell, cell * 0.8);
  ctx.restore();
}
