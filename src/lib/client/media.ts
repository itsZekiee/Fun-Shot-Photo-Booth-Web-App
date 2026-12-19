'use client';
import { SLOT_ASPECT, drawImageCover } from '../frames/geometry';

const imgCache = new Map<string, Promise<HTMLImageElement>>();

function loadHtmlImage(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

/**
 * CORS-safe image loader for L1–L4 photos, custom frames, and R2/S3 assets.
 * Always loads with crossOrigin="anonymous" (with a fetch-blob fallback using cache: 'no-store'
 * so tainted-canvas SecurityErrors never happen when exporting PNG/JPG/MP4).
 */
export function loadImage(url: string): Promise<HTMLImageElement> {
  let p = imgCache.get(url);
  if (!p) {
    p = (async () => {
      if (url.startsWith('blob:') || url.startsWith('data:')) {
        return loadHtmlImage(url, false);
      }
      // For same-origin dev-storage URLs, append a cache-busting flag without breaking SigV4 URLs
      const isSignedS3 = /[?&]X-Amz-Signature=/i.test(url);
      const safeUrl = isSignedS3
        ? url
        : `${url}${url.includes('?') ? '&' : '?'}cors=1`;
      try {
        return await loadHtmlImage(safeUrl, true);
      } catch {
        // Fallback: fetch with CORS + no-store and decode via same-origin blob URL (never taints canvas)
        const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
        if (!res.ok) throw new Error(`Image fetch failed (${res.status})`);
        const blobUrl = URL.createObjectURL(await res.blob());
        try {
          return await loadHtmlImage(blobUrl, false);
        } finally {
          setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
        }
      }
    })();
    p.catch(() => imgCache.delete(url));
    imgCache.set(url, p);
  }
  return p;
}

const MAX_W = 1040;

function cropToSlot(src: CanvasImageSource, sw: number, sh: number, mirror: boolean, slotAspect = SLOT_ASPECT): Promise<Blob> {
  let cw = sw;
  let ch = sh;
  if (sw / sh > slotAspect) cw = sh * slotAspect;
  else ch = sw / slotAspect;
  const outW = Math.min(MAX_W, Math.max(480, Math.round(cw)));
  const outH = Math.round(outW / slotAspect);
  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d')!;
  drawImageCover(ctx, src, sw, sh, 0, 0, outW, outH, mirror);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Capture failed'))), 'image/jpeg', 0.92));
}

/**
 * Grab the current video frame, locked to the active FrameManifest slot aspect ratio
 * via centered cover-crop math. `mirror` flips ONLY the camera draw, never text/borders.
 */
export function captureFromVideo(video: HTMLVideoElement, mirror = true, slotAspect = SLOT_ASPECT) {
  return cropToSlot(video, video.videoWidth, video.videoHeight, mirror, slotAspect);
}

/** Fallback for desktops without a webcam: use a photo from disk. */
export async function captureFromFile(file: File, slotAspect = SLOT_ASPECT) {
  const bmp = await createImageBitmap(file);
  try {
    return await cropToSlot(bmp, bmp.width, bmp.height, false, slotAspect);
  } finally {
    bmp.close();
  }
}

/**
 * Compresses & bounds custom PNG/WebP frame overlays to max 1200×3200px while preserving
 * full alpha transparency so uploads stay fast without losing strip resolution.
 */
export async function compressCustomFrame(
  file: File,
): Promise<{ blob: Blob; contentType: 'image/png' | 'image/webp' }> {
  const fallbackType: 'image/png' | 'image/webp' = file.type === 'image/webp' ? 'image/webp' : 'image/png';
  const bmp = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1200 / bmp.width, 3200 / bmp.height);
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    if (scale === 1 && file.size <= 1.2 * 1024 * 1024) {
      return { blob: file, contentType: fallbackType };
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, w, h);

    // Prefer high-quality alpha WebP when smaller; otherwise PNG
    const webp = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/webp', 0.92));
    if (webp && webp.type === 'image/webp' && (scale < 1 || webp.size < file.size)) {
      return { blob: webp, contentType: 'image/webp' };
    }
    const png = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (png && (scale < 1 || png.size < file.size)) {
      return { blob: png, contentType: 'image/png' };
    }
    return { blob: file, contentType: fallbackType };
  } finally {
    bmp.close();
  }
}
