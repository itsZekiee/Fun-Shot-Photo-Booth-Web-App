import type { CustomFontFamily, FilterId, TextAlign, ThemeId } from '../ids';
import { FOOTER_TOP, H, W, allSlots, slotRect, type Rect } from './geometry';
import { deckledPath, pixelHeart, roundRectPath, sparkle, speckles, star, type Ctx, type Rnd } from './draw';
import { drawFitted } from './text';

export interface TextParams {
  header: string;
  footer: string;
  /** null when the date stamp is switched off */
  dateText: string | null;
  songTitle: string | null;
  date: Date;
  fontFamily?: CustomFontFamily;
  /** 24..72 UI scale, scaled proportionally to the 1200×3200 canvas */
  fontSize?: number;
  textColor?: string;
  align?: TextAlign;
}

export interface ThemeDef {
  id: ThemeId;
  name: string;
  tagline: string;
  defaultFilter: FilterId;
  /** swatch gradient for UI chips */
  swatch: [string, string];
  labels: { header: string; footer: string };
  defaults: {
    header: string;
    footer: string;
    fontFamily: CustomFontFamily;
    fontSize: number;
    textColor: string;
    align: TextAlign;
  };
  fonts: string[];
  dateFormat: (d: Date) => string;
  unshotLabel: string;
  /** Layer 1 */
  drawBackground(ctx: Ctx, rnd: Rnd, bgColor?: string): void;
  /** Unshot-slot block (part of the photo-slot layer) */
  drawUnshot(ctx: Ctx, r: Rect, rnd: Rnd, bgColor?: string): void;
  /** Layer 3: transparent overlay (decor that sits above photos) */
  drawOverlay(ctx: Ctx, rnd: Rnd): void;
  /** Layer 4 */
  drawText(ctx: Ctx, t: TextParams): void;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const p2 = (n: number) => String(n).padStart(2, '0');
const longDate = (d: Date) => `${MONTHS[d.getMonth()]} ${p2(d.getDate())} ${d.getFullYear()}`;
const ledDate = (d: Date) => `'${p2(d.getFullYear() % 100)} ${p2(d.getMonth() + 1)} ${p2(d.getDate())}`;

const allRects = () => allSlots().map((s) => s.rect);

function alignX(align: TextAlign | undefined, fallback: number): { x: number; align: TextAlign } {
  const a: TextAlign = align ?? 'center';
  if (a === 'left') return { x: 80, align: 'left' };
  if (a === 'right') return { x: W - 80, align: 'right' };
  return { x: fallback, align: 'center' };
}

/** Scales UI fontSize (24–72) proportionally relative to a 36px baseline onto the 1200×3200 canvas. */
function scaledSize(basePx: number, customSize?: number) {
  if (!customSize) return basePx;
  return Math.round(basePx * (customSize / 36));
}

/* ───────────────────────────── 1. TORN PAPER ───────────────────────────── */
const tornPaper: ThemeDef = {
  id: 'torn_paper_bw',
  name: 'Torn Paper',
  tagline: 'Deckled edges, ink-black blocks, classic B&W.',
  defaultFilter: 'bw_classic',
  swatch: ['#F6F3EC', '#111111'],
  labels: { header: 'Header', footer: 'Footer' },
  defaults: {
    header: 'FUN SHOT',
    footer: 'friends, always',
    fontFamily: 'Montserrat',
    fontSize: 36,
    textColor: '#111111',
    align: 'center',
  },
  fonts: ['700 48px "Montserrat"'],
  dateFormat: longDate,
  unshotLabel: '#3a3a3a',
  drawBackground(ctx, rnd) {
    ctx.fillStyle = '#CDC5B8';
    ctx.fillRect(0, 0, W, H);
    speckles(ctx, rnd, 5000, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.08)'], 1, 3);
    const path = deckledPath(rnd, 24, 8, 14);
    for (const [o, a] of [[16, 0.07], [10, 0.09], [5, 0.12]] as const) {
      ctx.save();
      ctx.translate(o * 0.4, o);
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.fill(path);
      ctx.restore();
    }
    ctx.fillStyle = '#F6F3EC';
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(160,140,110,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    speckles(ctx, rnd, 3500, ['rgba(120,100,70,0.10)', 'rgba(255,255,255,0.5)'], 1, 2.5);
    ctx.restore();
  },
  drawUnshot(ctx, r) {
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  },
  drawOverlay(ctx) {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 5;
    for (const r of allRects()) ctx.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5);
    for (const [x, y, rot] of [[110, 70, -0.6], [1090, 70, 0.6]] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(232,218,180,0.82)';
      ctx.fillRect(-90, -24, 180, 48);
      ctx.strokeStyle = 'rgba(150,130,90,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-90, -24, 180, 48);
      ctx.restore();
    }
  },
  drawText(ctx, t) {
    const fam = t.fontFamily ?? 'Montserrat';
    const col = t.textColor ?? '#111111';
    const { x, align } = alignX(t.align, W / 2);
    drawFitted(ctx, t.header, { x, align, y: 160, maxW: 960, fontFamily: fam, weight: 700, maxSize: scaledSize(108, t.fontSize), minSize: 40, color: col, upper: fam === 'Montserrat', letterSpacingPx: fam === 'Montserrat' ? 6 : 1 });
    drawFitted(ctx, t.footer, { x, align, y: t.dateText ? 3010 : 3040, maxW: 960, fontFamily: fam, weight: 700, maxSize: scaledSize(60, t.fontSize), minSize: 26, color: col, upper: fam === 'Montserrat', letterSpacingPx: fam === 'Montserrat' ? 4 : 1 });
    if (t.dateText) drawFitted(ctx, t.dateText, { x, align, y: 3112, maxW: 760, fontFamily: fam, weight: 700, maxSize: 34, minSize: 20, color: '#6a6458', letterSpacingPx: 5 });
  },
};

/* ───────────────────────────── 2. RETRO 35MM ───────────────────────────── */
const retro35: ThemeDef = {
  id: 'retro_35mm',
  name: 'Retro 35mm',
  tagline: 'Aged film, sprocket holes and an LED date stamp.',
  defaultFilter: 'bw_contrast',
  swatch: ['#E7D8B8', '#FF6A13'],
  labels: { header: 'Header', footer: 'Footer' },
  defaults: {
    header: 'FUN SHOT 400',
    footer: 'developed with love',
    fontFamily: 'Courier Prime',
    fontSize: 36,
    textColor: '#3B2A1A',
    align: 'center',
  },
  fonts: ['700 48px "Courier Prime"', '400 48px "Courier Prime"'],
  dateFormat: ledDate,
  unshotLabel: '#4a3e32',
  drawBackground(ctx, rnd) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#EBDDBD');
    g.addColorStop(0.5, '#E3D2AB');
    g.addColorStop(1, '#D6C299');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    speckles(ctx, rnd, 9000, ['rgba(90,60,20,0.07)', 'rgba(255,250,235,0.14)'], 1, 3);
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    v.addColorStop(0, 'rgba(80,50,20,0)');
    v.addColorStop(1, 'rgba(80,50,20,0.28)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  },
  drawUnshot(ctx, r) {
    ctx.fillStyle = '#1B1612';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  },
  drawOverlay(ctx, rnd) {
    for (const x of [16, W - 16 - 28]) {
      for (let y = 26; y < H - 30; y += 72) {
        ctx.fillStyle = '#2A2018';
        roundRectPath(ctx, x, y, 28, 40, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + 4, y + 4, 20, 3);
      }
    }
    ctx.strokeStyle = 'rgba(60,40,20,0.35)';
    ctx.lineWidth = 3;
    for (const r of allRects()) ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3);
    ctx.fillStyle = '#E0701F';
    ctx.font = '700 24px "Courier Prime", monospace';
    ctx.textBaseline = 'middle';
    for (let row = 0; row < 4; row++) {
      const r = slotRect('LEFT', row);
      ctx.textAlign = 'left';
      ctx.fillText(`> ${row * 2 + 1}`, r.x + 4, r.y + r.h + 20);
      ctx.fillText(`${row * 2 + 1}A`, r.x + 140, r.y + r.h + 20);
      const rr = slotRect('RIGHT', row);
      ctx.textAlign = 'right';
      ctx.fillText(`${row * 2 + 2}`, rr.x + rr.w - 4, rr.y + rr.h + 20);
    }
    speckles(ctx, rnd, 700, ['rgba(255,255,255,0.35)', 'rgba(30,20,10,0.35)'], 1, 3.5);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(30,20,10,0.16)';
      const x = 60 + rnd() * 1080;
      ctx.beginPath();
      ctx.moveTo(x, rnd() * H);
      ctx.lineTo(x + (rnd() - 0.5) * 6, rnd() * H);
      ctx.stroke();
    }
  },
  drawText(ctx, t) {
    const fam = t.fontFamily ?? 'Courier Prime';
    const col = t.textColor ?? '#3B2A1A';
    const { x, align } = alignX(t.align, W / 2);
    drawFitted(ctx, t.header, { x, align, y: 160, maxW: 960, fontFamily: fam, weight: 700, maxSize: scaledSize(96, t.fontSize), minSize: 38, color: col, upper: fam === 'Courier Prime', letterSpacingPx: 3 });
    drawFitted(ctx, t.footer, { x: t.align ? x : 70, align: t.align ?? 'left', y: 3028, maxW: 780, fontFamily: fam, weight: 700, maxSize: scaledSize(52, t.fontSize), minSize: 24, color: col });
    if (t.dateText) {
      const base = { x: W - 70, y: 3128, maxW: 520, fontFamily: 'Courier Prime', weight: 700, maxSize: 64, minSize: 30, align: 'right' as const };
      drawFitted(ctx, t.dateText, { ...base, color: 'rgba(255,106,19,0.35)', stroke: { width: 16, color: 'rgba(255,106,19,0.22)' } });
      drawFitted(ctx, t.dateText, { ...base, color: '#FF6A13' });
    }
  },
};

/* ───────────────────────────── 3. POP ART ───────────────────────────── */
const popArt: ThemeDef = {
  id: 'pop_art',
  name: 'Pop Art',
  tagline: 'Halftone dots, thick borders, comic stars.',
  defaultFilter: 'vibrant_pop',
  swatch: ['#FFD52E', '#FF3B6B'],
  labels: { header: 'Header', footer: 'Footer' },
  defaults: {
    header: 'FUN SHOT!',
    footer: 'bff certified',
    fontFamily: 'Poppins',
    fontSize: 36,
    textColor: '#FFFFFF',
    align: 'center',
  },
  fonts: ['800 48px "Poppins"'],
  dateFormat: longDate,
  unshotLabel: '#444',
  drawBackground(ctx) {
    ctx.fillStyle = '#FFD52E';
    ctx.fillRect(0, 0, W, H);
    const sp = 44;
    for (let y = 0, row = 0; y < H + sp; y += sp * 0.87, row++) {
      for (let x = (row % 2) * (sp / 2); x < W + sp; x += sp) {
        const t = y / H;
        const r = 3 + t * 15;
        ctx.fillStyle = '#FF3B6B';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let y = 0, row = 0; y < H * 0.4; y += sp * 0.87, row++) {
      for (let x = (row % 2) * (sp / 2) + 10; x < W + sp; x += sp) {
        const d = Math.hypot(x - W, y) / 800;
        if (d > 1) continue;
        ctx.fillStyle = '#18C4E8';
        ctx.beginPath();
        ctx.arc(x, y, (1 - d) * 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  drawUnshot(ctx, r) {
    ctx.fillStyle = '#121212';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = 'rgba(255,213,46,0.18)';
    for (let y = r.y + 16; y < r.y + r.h; y += 26)
      for (let x = r.x + 16; x < r.x + r.w; x += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
  },
  drawOverlay(ctx) {
    for (const r of allRects()) {
      ctx.fillStyle = '#000';
      ctx.fillRect(r.x + r.w + 6, r.y + 12, 16, r.h + 6);
      ctx.fillRect(r.x + 12, r.y + r.h + 6, r.w + 10, 16);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 14;
      ctx.strokeRect(r.x - 7, r.y - 7, r.w + 14, r.h + 14);
    }
    const stars: [number, number, number, string, number][] = [
      [34, 240, 38, '#FF3B6B', 0.2],
      [1168, 940, 34, '#18C4E8', -0.3],
      [32, 1600, 34, '#FFFFFF', 0.4],
      [1166, 2930, 44, '#FF3B6B', -0.15],
      [600, 1580, 26, '#FFFFFF', 0.1],
    ];
    for (const [x, y, r, c, rot] of stars) {
      star(ctx, x, y, 8, r, r * 0.55, rot);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(1060, 250);
    ctx.rotate(0.22);
    star(ctx, 0, 0, 12, 105, 66);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 8;
    ctx.stroke();
    drawFitted(ctx, 'WOW!', { x: 0, y: 4, maxW: 130, fontFamily: 'Poppins', weight: 800, maxSize: 52, minSize: 30, color: '#FF3B6B', stroke: { width: 3, color: '#000' } });
    ctx.restore();
  },
  drawText(ctx, t) {
    const fam = t.fontFamily ?? 'Poppins';
    const col = t.textColor ?? '#FFFFFF';
    const { x, align } = alignX(t.align, 560);
    const { x: fx, align: fAlign } = alignX(t.align, W / 2);
    drawFitted(ctx, t.header, { x, align, y: 160, maxW: 820, fontFamily: fam, weight: 800, maxSize: scaledSize(116, t.fontSize), minSize: 44, color: col, upper: fam === 'Poppins', stroke: { width: 12, color: '#000' }, hardShadow: { dx: 9, dy: 9, color: '#000' } });
    drawFitted(ctx, t.footer, { x: fx, align: fAlign, y: t.dateText ? 3010 : 3040, maxW: 940, fontFamily: fam, weight: 800, maxSize: scaledSize(72, t.fontSize), minSize: 28, color: col, upper: fam === 'Poppins', stroke: { width: 10, color: '#000' }, hardShadow: { dx: 7, dy: 7, color: '#000' } });
    if (t.dateText) drawFitted(ctx, t.dateText, { x: fx, align: fAlign, y: 3118, maxW: 700, fontFamily: fam, weight: 800, maxSize: 42, minSize: 22, color: '#000', hardShadow: { dx: 4, dy: 4, color: '#FF3B6B' } });
  },
};

/* ───────────────────────────── 4. VALENTINES ───────────────────────────── */
const valentines: ThemeDef = {
  id: 'valentines',
  name: 'Valentines',
  tagline: 'Blush to crimson, ribbons and pixel hearts.',
  defaultFilter: 'rosy_glow',
  swatch: ['#FFE3EA', '#C2184B'],
  labels: { header: 'Couple names', footer: 'Note' },
  defaults: {
    header: 'Mia & Leo',
    footer: 'miles apart, never far',
    fontFamily: 'Playfair Display',
    fontSize: 36,
    textColor: '#8A0B2D',
    align: 'center',
  },
  fonts: ['italic 600 48px "Playfair Display"', 'italic 400 48px "Playfair Display"'],
  dateFormat: longDate,
  unshotLabel: '#B05070',
  drawBackground(ctx, rnd) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#FFE8EE');
    g.addColorStop(0.42, '#FFB4C8');
    g.addColorStop(1, '#B3123F');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) {
      pixelHeart(ctx, rnd() * W, rnd() * H, 5 + rnd() * 5, '#FFFFFF', '', (rnd() - 0.5) * 0.7, 0.16);
    }
  },
  drawUnshot(ctx, r) {
    ctx.fillStyle = '#7A1030';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    pixelHeart(ctx, r.x + r.w / 2, r.y + r.h / 2, 16, 'rgba(255,255,255,0.10)', '');
  },
  drawOverlay(ctx) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#C81848';
    ctx.lineWidth = 30;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.strokeStyle = 'rgba(255,170,195,0.8)';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.strokeStyle = 'rgba(90,0,25,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(37, 37, W - 74, H - 74);
    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(W / 2, 38);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.rotate(-0.32);
      ctx.fillStyle = '#C81848';
      ctx.beginPath();
      ctx.ellipse(70, 0, 76, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8A0B2D';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,190,205,0.55)';
      ctx.beginPath();
      ctx.ellipse(66, -10, 44, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#E02458';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8A0B2D';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 10;
    for (const r of allRects()) ctx.strokeRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10);
    const hearts: [number, number, number, number][] = [
      [34, 250, 7, -0.25],
      [1166, 940, 7, 0.3],
      [600, 1580, 6, 0.1],
      [34, 2240, 7, 0.25],
      [1164, 2935, 8, -0.2],
      [600, 940, 6, 0.0],
    ];
    for (const [x, y, c, rot] of hearts) pixelHeart(ctx, x, y, c, '#FF2D6F', '#8A0B2D', rot);
  },
  drawText(ctx, t) {
    const fam = t.fontFamily ?? 'Playfair Display';
    const headerCol = t.textColor ?? '#8A0B2D';
    const italic = fam === 'Playfair Display' ? ('italic' as const) : ('normal' as const);
    const { x, align } = alignX(t.align, W / 2);
    drawFitted(ctx, t.header, { x, align, y: 178, maxW: 860, fontFamily: fam, weight: 600, style: italic, maxSize: scaledSize(108, t.fontSize), minSize: 40, color: headerCol });
    drawFitted(ctx, t.footer, { x, align, y: t.dateText ? 3010 : 3040, maxW: 920, fontFamily: fam, weight: 400, style: italic, maxSize: scaledSize(62, t.fontSize), minSize: 26, color: '#FFFFFF' });
    if (t.dateText) drawFitted(ctx, t.dateText, { x, align, y: 3112, maxW: 700, fontFamily: fam, weight: 400, style: italic, maxSize: 38, minSize: 20, color: '#FFD3DE', letterSpacingPx: 4 });
  },
};

/* ───────────────────────────── 5. Y2K CHROME ───────────────────────────── */
const y2k: ThemeDef = {
  id: 'y2k_chrome',
  name: 'Y2K Chrome',
  tagline: 'Liquid metal, sparkles and a receipt-style footer.',
  defaultFilter: 'cool_flash',
  swatch: ['#F2F4F8', '#8D97A6'],
  labels: { header: 'Header', footer: 'Receipt line' },
  defaults: {
    header: 'FUN SHOT',
    footer: 'thank u 4 posing',
    fontFamily: 'Space Mono',
    fontSize: 36,
    textColor: '#262B35',
    align: 'center',
  },
  fonts: ['700 48px "Space Mono"', '400 48px "Space Mono"'],
  dateFormat: longDate,
  unshotLabel: '#6A7380',
  drawBackground(ctx, rnd) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    for (const [o, c] of [[0, '#F4F6FA'], [0.18, '#B3BCC9'], [0.34, '#F0F3F8'], [0.55, '#8F99A8'], [0.72, '#EDF0F5'], [0.88, '#A5AEBB'], [1, '#E6EAF0']] as const) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,70,90,0.05)';
      ctx.fillRect(0, rnd() * H, W, 1 + rnd() * 2);
    }
    const r = ctx.createRadialGradient(200, 400, 10, 200, 400, 700);
    r.addColorStop(0, 'rgba(150,225,255,0.35)');
    r.addColorStop(1, 'rgba(150,225,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  },
  drawUnshot(ctx, r) {
    const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    g.addColorStop(0, '#323944');
    g.addColorStop(1, '#10131A');
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  },
  drawOverlay(ctx, rnd) {
    for (const r of allRects()) {
      const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.35, '#8E98A8');
      g.addColorStop(0.65, '#F7F9FC');
      g.addColorStop(1, '#6F7A8A');
      ctx.strokeStyle = g;
      ctx.lineWidth = 16;
      ctx.strokeRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16);
      ctx.strokeStyle = 'rgba(20,25,35,0.65)';
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x - 0.5, r.y - 0.5, r.w + 1, r.h + 1);
    }
    const top = FOOTER_TOP + 30;
    const bottom = H - 36;
    for (const [o, a] of [[10, 0.08], [5, 0.12]] as const) {
      ctx.fillStyle = `rgba(30,40,60,${a})`;
      ctx.fillRect(110 + o * 0.4, top + o, 980, bottom - top);
    }
    ctx.fillStyle = '#FBFBF8';
    ctx.beginPath();
    ctx.moveTo(110, top + 14);
    for (let x = 110; x <= 1090; x += 28) ctx.lineTo(x + 14, top), ctx.lineTo(x + 28, top + 14);
    ctx.lineTo(1090, bottom);
    for (let x = 1090; x >= 110; x -= 28) ctx.lineTo(x - 14, bottom - 12), ctx.lineTo(x - 28, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,70,0.35)';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, top + 80);
    ctx.lineTo(1050, top + 80);
    ctx.stroke();
    ctx.setLineDash([]);
    const sp: [number, number, number][] = [[64, 296, 46], [1138, 1580, 40], [586, 960, 34], [66, 2250, 42], [1136, 300, 54], [1134, 2890, 44], [120, 90, 36]];
    for (const [x, y, r] of sp) {
      sparkle(ctx, x, y, r * 1.35);
      ctx.fillStyle = 'rgba(120,225,255,0.45)';
      ctx.fill();
      sparkle(ctx, x, y, r);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,90,120,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    speckles(ctx, rnd, 60, ['rgba(255,255,255,0.8)'], 2, 5);
  },
  drawText(ctx, t) {
    const fam = t.fontFamily ?? 'Space Mono';
    const g = ctx.createLinearGradient(0, 80, 0, 240);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, '#6C778A');
    g.addColorStop(1, '#2A303C');
    const { x, align } = alignX(t.align, W / 2);
    const headerColor = t.textColor && t.textColor.toLowerCase() !== '#262b35' ? t.textColor : g;
    drawFitted(ctx, t.header, { x, align, y: 160, maxW: 960, fontFamily: fam, weight: 700, maxSize: scaledSize(108, t.fontSize), minSize: 40, color: headerColor, upper: fam === 'Space Mono', stroke: { width: 3, color: 'rgba(30,40,60,0.7)' } });
    const top = FOOTER_TOP + 30;
    const ink = t.textColor ?? '#262B35';
    drawFitted(ctx, t.footer, { x, align, y: top + 42, maxW: 860, fontFamily: fam, weight: 700, maxSize: scaledSize(44, t.fontSize), minSize: 20, color: ink, upper: fam === 'Space Mono' });
    let y = top + 118;
    const small = { x, align, maxW: 860, fontFamily: 'Space Mono', weight: 400, maxSize: 28, minSize: 16, color: ink, upper: true } as const;
    if (t.dateText) {
      drawFitted(ctx, `DATE: ${t.dateText}`, { ...small, y });
      y += 40;
    }
    if (t.songTitle) {
      drawFitted(ctx, `SONG: ${t.songTitle}`, { ...small, y });
    }
    drawFitted(ctx, '* * * FUN SHOT * * *', { ...small, y: top + 200, maxSize: 22 });
  },
};

/* ───────────────────────────── 6. CUSTOM UPLOAD ───────────────────────────── */
const customUpload: ThemeDef = {
  id: 'custom_upload',
  name: 'Custom PNG',
  tagline: 'Your own transparent PNG/WebP overlay + background fill.',
  defaultFilter: 'natural',
  swatch: ['#FAF8F5', '#1A1A1A'],
  labels: { header: 'Header', footer: 'Footer / caption' },
  defaults: {
    header: 'FUN SHOT',
    footer: '2026',
    fontFamily: 'Playfair Display',
    fontSize: 36,
    textColor: '#FAF8F5',
    align: 'center',
  },
  fonts: ['600 48px "Playfair Display"', '400 48px "Inter"'],
  dateFormat: longDate,
  unshotLabel: '#666666',
  drawBackground(ctx, _rnd, bgColor = '#111111') {
    ctx.fillStyle = bgColor || '#111111';
    ctx.fillRect(0, 0, W, H);
  },
  drawUnshot(ctx, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
  },
  drawOverlay() {
    // The user's uploaded PNG/WebP overlay is drawn directly in render.ts (Layer 3).
  },
  drawText(ctx, t) {
    const fam = t.fontFamily ?? 'Playfair Display';
    const col = t.textColor ?? '#FAF8F5';
    const { x, align } = alignX(t.align, W / 2);
    const weight = fam === 'Pacifico' ? 400 : 700;
    drawFitted(ctx, t.header, { x, align, y: 155, maxW: 1020, fontFamily: fam, weight, maxSize: scaledSize(98, t.fontSize), minSize: 34, color: col });
    drawFitted(ctx, t.footer, { x, align, y: t.dateText ? 3010 : 3045, maxW: 1020, fontFamily: fam, weight: 400, maxSize: scaledSize(56, t.fontSize), minSize: 22, color: col });
    if (t.dateText) {
      drawFitted(ctx, t.dateText, { x, align, y: 3112, maxW: 860, fontFamily: 'Space Mono', weight: 400, maxSize: 30, minSize: 18, color: col, letterSpacingPx: 4 });
    }
  },
};

export const THEMES: Record<ThemeId, ThemeDef> = {
  torn_paper_bw: tornPaper,
  retro_35mm: retro35,
  pop_art: popArt,
  valentines,
  y2k_chrome: y2k,
  custom_upload: customUpload,
};

export const BUILTIN_THEME_LIST: ThemeDef[] = [tornPaper, retro35, popArt, valentines, y2k];
export const THEME_LIST: ThemeDef[] = [tornPaper, retro35, popArt, valentines, y2k, customUpload];
/** Falls back to customUpload for dynamic DB-backed template slugs so they use the PNG/WebP overlay pipeline. */
export const getTheme = (id: string): ThemeDef => THEMES[id as ThemeId] ?? customUpload;
