import type { FilterId } from '../ids';
import { mulberry32 } from './geometry';

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/**
 * Per-pixel filter presets. Done in JS (not ctx.filter) so the output is identical in
 * Chrome/Firefox/Safari and in the exported PNG/JPG/MP4 frames.
 */
export function applyFilter(ctx: CanvasRenderingContext2D, w: number, h: number, filter: FilterId, seed = 1) {
  if (filter === 'natural') return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const rnd = mulberry32(seed * 7919 + 13);

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;

    switch (filter) {
      case 'bw_classic': {
        const v = clamp((l - 128) * 1.1 + 132);
        r = g = b = v;
        break;
      }
      case 'bw_contrast': {
        const grain = (rnd() - 0.5) * 26;
        const v = clamp((l - 128) * 1.55 + 124 + grain);
        r = g = b = v;
        break;
      }
      case 'vibrant_pop': {
        const sat = 1.55;
        r = l + (r - l) * sat;
        g = l + (g - l) * sat;
        b = l + (b - l) * sat;
        r = (r - 128) * 1.14 + 134;
        g = (g - 128) * 1.14 + 134;
        b = (b - 128) * 1.14 + 134;
        break;
      }
      case 'rosy_glow': {
        r = r * 0.9 + 28 + 10;
        g = g * 0.9 + 20;
        b = b * 0.9 + 26 + 4;
        r = (r - 128) * 0.96 + 130;
        g = (g - 128) * 0.96 + 126;
        b = (b - 128) * 0.96 + 128;
        break;
      }
      case 'cool_flash': {
        const sat = 0.88;
        r = l + (r - l) * sat;
        g = l + (g - l) * sat;
        b = l + (b - l) * sat;
        r = r * 0.92;
        g = g * 1.0 + 3;
        b = b * 1.08 + 10;
        r = (r - 128) * 1.14 + 132;
        g = (g - 128) * 1.14 + 134;
        b = (b - 128) * 1.14 + 136;
        break;
      }
    }
    d[i] = clamp(r);
    d[i + 1] = clamp(g);
    d[i + 2] = clamp(b);
  }
  ctx.putImageData(img, 0, 0);
}
