'use client';

import { drawQrToCanvas } from './qrcode';

export type PrinterWidthMm = 58 | 80;
export type DitherMode = 'atkinson' | 'floyd_steinberg' | 'threshold';

export interface ThermalReceiptFooter {
  logoImage?: HTMLImageElement | HTMLCanvasElement | null;
  shopName?: string | null;
  dateText?: string | null;
  promoMessage?: string | null;
  qrUrl?: string | null;
}

export interface ThermalRasterOptions {
  widthMm: PrinterWidthMm;
  ditherMode: DitherMode;
  /** Contrast multiplier: 0.6 – 1.6 (default 1.0) */
  contrast?: number;
  footer?: ThermalReceiptFooter | null;
}

export interface ThermalRasterResult {
  width: number;
  height: number;
  widthMm: PrinterWidthMm;
  /** 1-bit pixel matrix (length = width * height): 1 = black (burn dot), 0 = white (paper) */
  bits: Uint8Array;
  /** Preview <canvas> containing pure black (#000) and white (#FFF) pixels */
  canvas: HTMLCanvasElement;
  /** Execution duration in milliseconds */
  durationMs: number;
}

export function printerDotsForWidth(widthMm: PrinterWidthMm): number {
  return widthMm === 80 ? 576 : 384;
}

function clampContrast(v: number | undefined): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 1.0;
  return Math.min(1.6, Math.max(0.6, v));
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${line} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function renderFooterCanvas(width: number, footer: ThermalReceiptFooter): HTMLCanvasElement {
  const isWide = width >= 500;
  const padX = isWide ? 24 : 16;
  const maxTextW = width - padX * 2;
  const titleSize = isWide ? 28 : 22;
  const bodySize = isWide ? 18 : 14;
  const metaSize = isWide ? 15 : 12;

  const shopName = footer.shopName?.trim().slice(0, 60) || '';
  const dateText = footer.dateText?.trim().slice(0, 40) || '';
  const promo = footer.promoMessage?.trim().slice(0, 80) || '';
  const qrUrl = footer.qrUrl?.trim() || '';

  // Measure height using a scratch canvas
  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = 10;
  const mctx = scratch.getContext('2d')!;

  let h = 22; // top dashed separator padding
  let logoDrawW = 0;
  let logoDrawH = 0;
  if (footer.logoImage) {
    const lw = (footer.logoImage as HTMLImageElement).naturalWidth || footer.logoImage.width;
    const lh = (footer.logoImage as HTMLImageElement).naturalHeight || footer.logoImage.height;
    if (lw > 0 && lh > 0) {
      const maxLogoW = Math.round(width * 0.52);
      const maxLogoH = isWide ? 86 : 64;
      const s = Math.min(maxLogoW / lw, maxLogoH / lh, 1);
      logoDrawW = Math.max(1, Math.round(lw * s));
      logoDrawH = Math.max(1, Math.round(lh * s));
      h += logoDrawH + 14;
    }
  }

  mctx.font = `700 ${titleSize}px sans-serif`;
  const titleLines = shopName ? wrapText(mctx, shopName, maxTextW) : [];
  if (titleLines.length) h += titleLines.length * (titleSize + 6) + 6;

  if (dateText) h += metaSize + 10;

  mctx.font = `600 ${bodySize}px sans-serif`;
  const promoLines = promo ? wrapText(mctx, promo, maxTextW) : [];
  if (promoLines.length) h += promoLines.length * (bodySize + 6) + 10;

  const qrBoxSize = qrUrl ? (isWide ? 220 : 180) : 0;
  if (qrUrl) h += qrBoxSize + 36;

  h += 24; // bottom paper feed margin

  const out = document.createElement('canvas');
  out.width = width;
  out.height = Math.ceil(h);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, out.height);

  // Dashed cut/header rule
  let y = 14;
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();
  ctx.restore();
  y += 14;

  if (footer.logoImage && logoDrawW > 0 && logoDrawH > 0) {
    ctx.drawImage(footer.logoImage, Math.round((width - logoDrawW) / 2), y, logoDrawW, logoDrawH);
    y += logoDrawH + 14;
  }

  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  if (titleLines.length) {
    ctx.font = `700 ${titleSize}px sans-serif`;
    for (const line of titleLines) {
      ctx.fillText(line, width / 2, y);
      y += titleSize + 6;
    }
    y += 4;
  }

  if (dateText) {
    ctx.font = `600 ${metaSize}px monospace`;
    ctx.fillText(dateText, width / 2, y);
    y += metaSize + 10;
  }

  if (promoLines.length) {
    ctx.font = `600 ${bodySize}px sans-serif`;
    for (const line of promoLines) {
      ctx.fillText(line, width / 2, y);
      y += bodySize + 6;
    }
    y += 8;
  }

  if (qrUrl) {
    const drawn = drawQrToCanvas(ctx, qrUrl, Math.round((width - qrBoxSize) / 2), y, qrBoxSize, '#000000', '#FFFFFF');
    y += drawn + 8;
    ctx.font = `700 ${metaSize}px monospace`;
    ctx.fillText('SCAN FOR DIGITAL COPY', width / 2, y);
  }

  return out;
}

/**
 * Pure client-side thermal receipt rasterizer.
 * Converts any strip canvas (e.g. 1200×3200) to a crisp 1-bit monochrome bitmap at 384px (58mm) or 576px (80mm)
 * using Atkinson, Floyd-Steinberg, or Threshold dithering, plus an optional non-dithered sharp footer + QR code.
 */
export function rasterizeForThermal(
  sourceCanvas: HTMLCanvasElement,
  options: ThermalRasterOptions,
): ThermalRasterResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const targetW = printerDotsForWidth(options.widthMm);
  const srcW = Math.max(1, sourceCanvas.width);
  const srcH = Math.max(1, sourceCanvas.height);
  const stripH = Math.max(1, Math.round((srcH * targetW) / srcW));
  const contrast = clampContrast(options.contrast);

  // 1. Scale photo strip cleanly to target thermal dot width
  const work = document.createElement('canvas');
  work.width = targetW;
  work.height = stripH;
  const wctx = work.getContext('2d', { willReadFrequently: true })!;
  wctx.fillStyle = '#FFFFFF';
  wctx.fillRect(0, 0, targetW, stripH);
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = 'high';
  wctx.drawImage(sourceCanvas, 0, 0, srcW, srcH, 0, 0, targetW, stripH);

  const imgData = wctx.getImageData(0, 0, targetW, stripH);
  const rgba = imgData.data;
  const n = targetW * stripH;

  // 2. Luminance grayscale (0.299R + 0.587G + 0.114B) + contrast bias around 128
  const lum = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const a = rgba[p + 3] / 255;
    const r = rgba[p] * a + 255 * (1 - a);
    const g = rgba[p + 1] * a + 255 * (1 - a);
    const b = rgba[p + 2] * a + 255 * (1 - a);
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const adjusted = (gray - 128) * contrast + 128;
    lum[i] = adjusted < 0 ? 0 : adjusted > 255 ? 255 : adjusted;
  }

  // 3. 1-bit dithering on the photo strip
  const stripBits = new Uint8Array(n);
  const mode = options.ditherMode;

  if (mode === 'threshold') {
    for (let i = 0; i < n; i++) {
      stripBits[i] = lum[i] < 128 ? 1 : 0;
    }
  } else if (mode === 'floyd_steinberg') {
    for (let y = 0; y < stripH; y++) {
      const rowOff = y * targetW;
      for (let x = 0; x < targetW; x++) {
        const idx = rowOff + x;
        const oldVal = lum[idx];
        const isBlack = oldVal < 128;
        stripBits[idx] = isBlack ? 1 : 0;
        const err = oldVal - (isBlack ? 0 : 255);
        if (x + 1 < targetW) lum[idx + 1] += err * (7 / 16);
        if (y + 1 < stripH) {
          const nextRow = rowOff + targetW;
          if (x > 0) lum[nextRow + x - 1] += err * (3 / 16);
          lum[nextRow + x] += err * (5 / 16);
          if (x + 1 < targetW) lum[nextRow + x + 1] += err * (1 / 16);
        }
      }
    }
  } else {
    // Atkinson dithering (distributes 6/8 of error — preserves midtone skin clarity on thermal paper)
    for (let y = 0; y < stripH; y++) {
      const rowOff = y * targetW;
      for (let x = 0; x < targetW; x++) {
        const idx = rowOff + x;
        const oldVal = lum[idx];
        const isBlack = oldVal < 128;
        stripBits[idx] = isBlack ? 1 : 0;
        const err = (oldVal - (isBlack ? 0 : 255)) * 0.125;
        if (x + 1 < targetW) lum[idx + 1] += err;
        if (x + 2 < targetW) lum[idx + 2] += err;
        if (y + 1 < stripH) {
          const nextRow = rowOff + targetW;
          if (x > 0) lum[nextRow + x - 1] += err;
          lum[nextRow + x] += err;
          if (x + 1 < targetW) lum[nextRow + x + 1] += err;
        }
        if (y + 2 < stripH) {
          lum[rowOff + targetW * 2 + x] += err;
        }
      }
    }
  }

  // 4. Optional crisp monochrome footer (sharp threshold so QR modules & text never blur)
  const hasFooter = !!(
    options.footer &&
    (options.footer.logoImage ||
      options.footer.shopName?.trim() ||
      options.footer.dateText?.trim() ||
      options.footer.promoMessage?.trim() ||
      options.footer.qrUrl?.trim())
  );

  let footerH = 0;
  let footerBits: Uint8Array | null = null;
  if (hasFooter && options.footer) {
    const fCanvas = renderFooterCanvas(targetW, options.footer);
    footerH = fCanvas.height;
    const fData = fCanvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, targetW, footerH).data;
    const fn = targetW * footerH;
    footerBits = new Uint8Array(fn);
    for (let i = 0, p = 0; i < fn; i++, p += 4) {
      const a = fData[p + 3] / 255;
      const g = (0.299 * fData[p] + 0.587 * fData[p + 1] + 0.114 * fData[p + 2]) * a + 255 * (1 - a);
      footerBits[i] = g < 160 ? 1 : 0;
    }
  }

  // 5. Merge into final 1-bit bitmap and pure B&W preview canvas
  const totalH = stripH + footerH;
  const bits = new Uint8Array(targetW * totalH);
  bits.set(stripBits, 0);
  if (footerBits) bits.set(footerBits, stripBits.length);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = totalH;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(targetW, totalH);
  const outData = outImg.data;
  for (let i = 0, p = 0; i < bits.length; i++, p += 4) {
    const v = bits[i] ? 0 : 255;
    outData[p] = v;
    outData[p + 1] = v;
    outData[p + 2] = v;
    outData[p + 3] = 255;
  }
  octx.putImageData(outImg, 0, 0);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    width: targetW,
    height: totalH,
    widthMm: options.widthMm,
    bits,
    canvas: outCanvas,
    durationMs: Math.round((t1 - t0) * 10) / 10,
  };
}

/**
 * Triggers universal OS browser printing (`window.print()`) with dynamic `@page` receipt width
 * so 58mm and 80mm printers work reliably across Desktop Chrome, Safari, iPadOS, and Android.
 */
export function printThermalViaBrowser(result: ThermalRasterResult): Promise<void> {
  return new Promise((resolve) => {
    const styleId = 'fs-thermal-page-style';
    const rootId = 'fs-thermal-print-root';

    document.getElementById(styleId)?.remove();
    document.getElementById(rootId)?.remove();

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `@media print { @page { size: ${result.widthMm}mm auto; margin: 0; } }`;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = rootId;
    root.style.width = `${result.widthMm}mm`;

    const img = document.createElement('img');
    img.src = result.canvas.toDataURL('image/png');
    img.alt = 'Thermal receipt print';
    img.style.width = '100%';
    img.style.height = 'auto';
    img.style.display = 'block';
    img.style.imageRendering = 'pixelated';
    root.appendChild(img);
    document.body.appendChild(root);
    document.body.classList.add('fs-printing-receipt');

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('fs-printing-receipt');
      document.getElementById(rootId)?.remove();
      document.getElementById(styleId)?.remove();
      window.removeEventListener('afterprint', cleanup);
      resolve();
    };

    window.addEventListener('afterprint', cleanup);
    const trigger = () => {
      window.print();
      // Fallback cleanup for browsers that do not reliably fire afterprint
      setTimeout(cleanup, 1500);
    };

    if (img.complete) requestAnimationFrame(trigger);
    else {
      img.onload = () => requestAnimationFrame(trigger);
      img.onerror = cleanup;
    }
  });
}
