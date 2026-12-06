'use client';
import { useEffect, useState } from 'react';
import { loadImage } from './media';

/** Loads (CORS-enabled) images for the canvas engine; keeps previous images while new ones load. */
export function useImages(urls: (string | null)[]) {
  const [imgs, setImgs] = useState<(HTMLImageElement | null)[]>(() => urls.map(() => null));
  const key = urls.join('|');
  useEffect(() => {
    let on = true;
    Promise.all(urls.map((u) => (u ? loadImage(u).catch(() => null) : Promise.resolve(null)))).then((r) => {
      if (on) setImgs(r);
    });
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return imgs;
}

export function useSingleImage(url: string | null | undefined) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) {
      setImg(null);
      return;
    }
    let on = true;
    loadImage(url)
      .then((loaded) => on && setImg(loaded))
      .catch(() => on && setImg(null));
    return () => {
      on = false;
    };
  }, [url]);
  return img;
}
