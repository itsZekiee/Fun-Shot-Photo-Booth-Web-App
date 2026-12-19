'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLayoutManifest } from '@/lib/frames/geometry';
import { CLASSIC_THEME_LIST, STUDIO_LAYOUT_LIST } from '@/lib/frames/themes';
import { FILTER_LABELS, type DynamicFrameTemplate } from '@/lib/ids';
import { useSingleImage } from '@/lib/client/useImages';
import { SampleStrip } from './StripCanvas';

function DynamicSampleCard({ tpl }: { tpl: DynamicFrameTemplate }) {
  const overlayImg = useSingleImage(tpl.overlayImageUrl);
  return (
    <article className="w-[220px] shrink-0 snap-start sm:w-[235px]">
      <Link
        href={`/booth?frame=${encodeURIComponent(tpl.slug)}`}
        className="group block w-full rounded-3xl border border-hairline bg-cream/40 p-4 text-left transition hover:-translate-y-1 hover:border-ink/45 hover:bg-cream"
      >
        <div className="mx-auto w-full overflow-hidden rounded-[4px] shadow-card">
          <SampleStrip
            themeId={tpl.slug}
            scale={0.22}
            overrides={{
              filter: tpl.defaultFilterPreset,
              frameBgColor: tpl.defaultBgColor,
              customFrameImage: overlayImg,
              fontFamily: tpl.defaultFontFamily,
              fontSize: tpl.defaultFontSize,
              textColor: tpl.defaultTextColor,
              align: tpl.defaultAlign,
            }}
          />
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <h3 className="truncate text-sm font-semibold text-ink">{tpl.name}</h3>
          <span className="text-xs text-ink/45 transition group-hover:translate-x-0.5 group-hover:text-ink">→</span>
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink/55">2×4 Dual Strip • 1200×3200px</p>
        <p className="mt-1.5 text-[11px] leading-snug text-ink/55">{FILTER_LABELS[tpl.defaultFilterPreset]}</p>
      </Link>
    </article>
  );
}

export function FrameStudioShowcase({ dynamicTemplates = [] }: { dynamicTemplates?: DynamicFrameTemplate[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, dynamicTemplates.length]);

  const go = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const card = el.querySelector('article')?.clientWidth ?? 240;
    el.scrollBy({ left: dir * (card + 20) * 1.5, behavior: 'smooth' });
  };

  const arrow =
    'hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline bg-white text-base text-ink shadow-card transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-30 sm:grid';

  return (
    <section id="frame-studio" className="scroll-mt-20 border-b border-hairline bg-white py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">frame studio · strips &amp; 4r prints</p>
            <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl md:text-5xl">Choose or Upload Your Frame</h2>
          </div>
          <div className="flex items-center justify-between gap-4 md:justify-end">
            <p className="max-w-md text-sm leading-relaxed text-ink/65">
              Classic 2×4 themes, your own transparent PNG, or studio print layouts A, B, C, D, F, J &amp; L (2 frames).
            </p>
          </div>
        </div>

        {/* Classic Themes Carousel */}
        <div className="mt-8 flex items-center gap-3 md:mt-10 md:gap-4">
          <button type="button" aria-label="Previous frames" className={arrow} onClick={() => go(-1)} disabled={edge.start}>
            ←
          </button>
          <div
            ref={scroller}
            onScroll={measure}
            className="no-scrollbar -mx-5 flex flex-1 snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 py-3 sm:mx-0 sm:gap-5 sm:px-0 sm:py-4"
          >
            {CLASSIC_THEME_LIST.map((t) => (
              <article key={t.id} className="w-[62vw] max-w-[230px] shrink-0 snap-start sm:w-[225px]">
                <Link
                  href={`/booth?frame=${t.id}`}
                  className="group block w-full rounded-3xl border border-hairline bg-cream/40 p-3.5 text-left transition hover:-translate-y-1 hover:border-ink/45 hover:bg-cream sm:p-4"
                >
                  <div className="mx-auto w-full overflow-hidden rounded-[4px] shadow-card">
                    <SampleStrip themeId={t.id} scale={0.22} />
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">{t.name}</h3>
                    <span className="text-xs text-ink/45 transition group-hover:translate-x-0.5 group-hover:text-ink">→</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink/55">2×4 Dual Strip</p>
                  <p className="mt-1 text-[11px] leading-snug text-ink/55">{FILTER_LABELS[t.defaultFilter]}</p>
                </Link>
              </article>
            ))}
            {dynamicTemplates.map((tpl) => (
              <DynamicSampleCard key={tpl.id} tpl={tpl} />
            ))}
          </div>
          <button type="button" aria-label="Next frames" className={arrow} onClick={() => go(1)} disabled={edge.end}>
            →
          </button>
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/40 sm:hidden">Swipe to browse →</p>

        {/* Studio Print Layouts Grid (A, B, C, D, F, J, L×2) */}
        <div className="mt-14 border-t border-hairline pt-12">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">new · studio print layouts</p>
              <h3 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">6×2 Strips &amp; 6×4 (4R) Prints</h3>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/50">
              Layouts A · B · C · D · F · J · L (2 Frames)
            </p>
          </div>

          <div className="no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {STUDIO_LAYOUT_LIST.map((t) => {
              const m = getLayoutManifest(t.id);
              const isLandscape = m.orientation === 'landscape';
              return (
                <article
                  key={t.id}
                  className={`${isLandscape ? 'w-[76vw] max-w-[310px]' : 'w-[60vw] max-w-[240px]'} shrink-0 snap-start sm:w-auto sm:max-w-none`}
                >
                  <Link
                    href={`/booth?frame=${t.id}`}
                    className="group flex h-full flex-col rounded-3xl border border-hairline bg-cream/45 p-3.5 text-left transition hover:-translate-y-1 hover:border-ink/45 hover:bg-cream sm:p-4"
                  >
                    <div className="grid flex-1 place-items-center rounded-2xl bg-white p-3 shadow-inner">
                      <div className={`${isLandscape ? 'w-full' : 'w-[68%] sm:w-[72%]'} overflow-hidden rounded-[3px] shadow-card`}>
                        <SampleStrip themeId={t.id} scale={isLandscape ? 0.2 : 0.22} />
                      </div>
                    </div>
                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-ink">{t.name}</h4>
                      <span className="text-xs text-ink/45 transition group-hover:translate-x-0.5 group-hover:text-ink">→</span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink/55">{m.sizeLabel}</p>
                    <p className="mt-1 text-[11px] leading-snug text-ink/55">{t.tagline}</p>
                  </Link>
                </article>
              );
            })}
          </div>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/40 sm:hidden">Swipe to see all 7 layouts →</p>
        </div>
      </div>
    </section>
  );
}
