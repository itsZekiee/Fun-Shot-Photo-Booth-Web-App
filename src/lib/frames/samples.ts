import type { ThemeId } from '../ids';
import { getTheme } from './themes';
import type { PhotoSource, StripState } from './render';

export const SAMPLE_LEFT_URLS = [
  '/samples/p1-1.jpg',
  '/samples/p1-2.jpg',
  '/samples/p1-3.jpg',
  '/samples/p1-4.jpg',
] as const;

export const SAMPLE_RIGHT_URLS = [
  '/samples/p2-1.jpg',
  '/samples/p2-2.jpg',
  '/samples/p2-3.jpg',
  '/samples/p2-4.jpg',
] as const;

let loadedPromise: Promise<{ left: HTMLImageElement[]; right: HTMLImageElement[] }> | null = null;

function loadOne(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sample ${src}`));
    img.src = src;
  });
}

/** Loads and caches the 8 real Unsplash portrait photos from /public/samples/. */
export function loadSamplePhotos(): Promise<{ left: HTMLImageElement[]; right: HTMLImageElement[] }> {
  if (!loadedPromise) {
    loadedPromise = Promise.all([
      Promise.all(SAMPLE_LEFT_URLS.map(loadOne)),
      Promise.all(SAMPLE_RIGHT_URLS.map(loadOne)),
    ]).then(([left, right]) => ({ left, right }));
    loadedPromise.catch(() => {
      loadedPromise = null;
    });
  }
  return loadedPromise;
}

export function sampleStripState(
  themeId: ThemeId | string,
  photos: { left: (PhotoSource | null)[]; right: (PhotoSource | null)[] },
  opts: { names?: boolean } = {},
): StripState {
  const t = getTheme(themeId);
  return {
    themeId,
    filter: t.defaultFilter,
    left: photos.left,
    right: photos.right,
    header: t.defaults.header,
    footer: t.defaults.footer,
    fontFamily: t.defaults.fontFamily,
    fontSize: t.defaults.fontSize,
    textColor: t.defaults.textColor,
    align: t.defaults.align,
    frameBgColor: t.defaultBgColor,
    showDateStamp: true,
    date: new Date(2026, 1, 14),
    songTitle: 'Chrome Sunset',
    showSlotLabels: opts.names,
  };
}
