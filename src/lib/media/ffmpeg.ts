'use client';
import type { FFmpeg } from '@ffmpeg/ffmpeg';

let loading: Promise<{ ff: FFmpeg; mode: 'multi' | 'single' }> | null = null;

const isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

async function boot(mode: 'multi' | 'single') {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const { toBlobURL } = await import('@ffmpeg/util');
  const base = (process.env.NEXT_PUBLIC_FFMPEG_BASE || '/ffmpeg').replace(/\/$/, '');
  const dir = `${base}/${mode === 'multi' ? 'mt' : 'st'}`;
  const ff = new FFmpeg();
  const coreURL = await toBlobURL(`${dir}/ffmpeg-core.js`, 'text/javascript');
  const wasmURL = await toBlobURL(`${dir}/ffmpeg-core.wasm`, 'application/wasm');
  const workerURL = mode === 'multi' ? await toBlobURL(`${dir}/ffmpeg-core.worker.js`, 'text/javascript') : undefined;
  await ff.load({ coreURL, wasmURL, ...(workerURL ? { workerURL } : {}) });
  return { ff, mode };
}

/**
 * Multi-threaded core only when the page is cross-origin isolated (COOP/COEP headers in next.config)
 * AND the device is not mobile. Otherwise (or if MT fails) the single-threaded core is used.
 */
export function getFFmpeg() {
  loading ??= (async () => {
    const canMulti = typeof SharedArrayBuffer !== 'undefined' && self.crossOriginIsolated && !isMobile();
    if (canMulti) {
      try {
        return await boot('multi');
      } catch (e) {
        console.warn('[ffmpeg] multi-thread core failed, falling back to single-thread', e);
      }
    }
    return boot('single');
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}
