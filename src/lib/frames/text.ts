type Ctx = CanvasRenderingContext2D;

export interface FitOptions {
  x: number; // center x (for align=center)
  y: number; // vertical center of the text block
  maxW: number;
  fontFamily: string;
  weight?: string | number;
  style?: 'normal' | 'italic';
  maxSize: number;
  minSize: number;
  color: string | CanvasGradient;
  align?: CanvasTextAlign;
  upper?: boolean;
  lineHeight?: number;
  /** hard offset drop shadow (pop art) */
  hardShadow?: { dx: number; dy: number; color: string };
  stroke?: { width: number; color: string };
  glow?: { blur: number; color: string };
  letterSpacingPx?: number;
}

const FONT_VAR_MAP: Record<string, string> = {
  'Playfair Display': '--font-playfair',
  Montserrat: '--font-montserrat',
  'Courier Prime': '--font-courier-prime',
  Poppins: '--font-poppins',
  'Space Mono': '--font-space-mono',
  Pacifico: '--font-pacifico',
  Inter: '--font-inter',
};

/** Resolves next/font/google CSS variables to the actual @font-face family name so HTML5 <canvas> uses them. */
export function resolveCanvasFontFamily(family: string): string {
  if (typeof document !== 'undefined') {
    const varName = FONT_VAR_MAP[family];
    if (varName) {
      const resolved = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
      if (resolved) return resolved;
    }
  }
  return `"${family}"`;
}

const fontStr = (o: FitOptions, size: number) =>
  `${o.style ?? 'normal'} ${o.weight ?? 400} ${size}px ${resolveCanvasFontFamily(o.fontFamily)}`;

function setSpacing(ctx: Ctx, px?: number) {
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = px ? `${px}px` : '0px';
}

/**
 * Auto-fits text: shrinks from maxSize to minSize on one line; if it still overflows it
 * wraps onto (at most) two balanced lines and shrinks further if required. Returns the lines drawn.
 */
export function drawFitted(ctx: Ctx, raw: string, o: FitOptions): string[] {
  const text = (o.upper ? raw.toUpperCase() : raw).trim();
  if (!text) return [];
  ctx.save();
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'middle';
  setSpacing(ctx, o.letterSpacingPx);

  const measure = (s: string, size: number) => {
    ctx.font = fontStr(o, size);
    return ctx.measureText(s).width;
  };

  let size = o.maxSize;
  let lines = [text];
  while (size > o.minSize && measure(text, size) > o.maxW) size -= 2;

  if (measure(text, size) > o.maxW) {
    // two-line balanced wrap
    const words = text.split(/\s+/);
    if (words.length > 1) {
      let best = { diff: Infinity, a: text, b: '' };
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' ');
        const b = words.slice(i).join(' ');
        const diff = Math.abs(measure(a, size) - measure(b, size));
        if (diff < best.diff) best = { diff, a, b };
      }
      lines = [best.a, best.b];
    }
    // final shrink so the widest line fits (down to 55% of min)
    const floor = o.minSize * 0.55;
    while (size > floor && Math.max(...lines.map((l) => measure(l, size))) > o.maxW) size -= 1;
  }

  ctx.font = fontStr(o, size);
  const lh = size * (o.lineHeight ?? 1.1);
  const startY = o.y - ((lines.length - 1) * lh) / 2;
  const ax = o.x;

  lines.forEach((line, i) => {
    const y = startY + i * lh;
    if (o.hardShadow) {
      ctx.fillStyle = o.hardShadow.color;
      ctx.fillText(line, ax + o.hardShadow.dx, y + o.hardShadow.dy);
      if (o.stroke) {
        ctx.lineWidth = o.stroke.width;
        ctx.strokeStyle = o.hardShadow.color;
        ctx.lineJoin = 'round';
        ctx.strokeText(line, ax + o.hardShadow.dx, y + o.hardShadow.dy);
      }
    }
    if (o.glow) {
      ctx.shadowColor = o.glow.color;
      ctx.shadowBlur = o.glow.blur;
    }
    if (o.stroke) {
      ctx.lineWidth = o.stroke.width;
      ctx.strokeStyle = o.stroke.color;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, ax, y);
    }
    ctx.fillStyle = o.color;
    ctx.fillText(line, ax, y);
    ctx.shadowBlur = 0;
  });
  ctx.restore();
  return lines;
}
