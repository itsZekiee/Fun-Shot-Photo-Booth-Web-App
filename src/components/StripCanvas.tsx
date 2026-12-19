'use client';
import { useEffect, useRef, useState } from 'react';
import { getLayoutManifest } from '@/lib/frames/geometry';
import { loadSamplePhotos, sampleStripState } from '@/lib/frames/samples';
import { getTheme } from '@/lib/frames/themes';
import { loadThemeFonts, renderStrip, type StripState } from '@/lib/frames/render';

interface Props {
  state: StripState;
  /** render scale relative to the layout's native base canvas */
  scale?: number;
  className?: string;
  label?: string;
}

/** Renders the real 4-layer frame engine into a <canvas>; CSS makes it responsive. */
export function StripCanvas({ state, scale = 0.25, className = '', label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const manifest = getLayoutManifest(String(state.themeId));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadThemeFonts(String(state.themeId), state.fontFamily);
      if (cancelled || !ref.current) return;
      renderStrip(ref.current, state, scale);
    })();
    return () => {
      cancelled = true;
    };
  }, [state, scale]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label ?? `${getTheme(String(state.themeId)).name} photo strip preview`}
      className={className}
      style={{ aspectRatio: `${manifest.canvasW} / ${manifest.canvasH}`, width: '100%', height: 'auto', display: 'block' }}
    />
  );
}

/** Preview strip rendered with real Unsplash portrait photos from /public/samples/. */
export function SampleStrip({
  themeId,
  scale = 0.25,
  className = '',
  overrides,
}: {
  themeId: string;
  scale?: number;
  className?: string;
  overrides?: Partial<StripState>;
}) {
  const [base, setBase] = useState<StripState | null>(null);
  const manifest = getLayoutManifest(themeId);

  useEffect(() => {
    let alive = true;
    loadSamplePhotos()
      .then((photos) => {
        if (alive) setBase(sampleStripState(themeId, photos));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [themeId]);

  if (!base)
    return (
      <div
        className={`${className} animate-pulse bg-[#EAE5DD]`}
        style={{ aspectRatio: `${manifest.canvasW} / ${manifest.canvasH}`, width: '100%' }}
      />
    );
  const merged: StripState = overrides ? { ...base, ...overrides } : base;
  return <StripCanvas state={merged} scale={scale} className={className} label={`${getTheme(themeId).name} frame preview`} />;
}
