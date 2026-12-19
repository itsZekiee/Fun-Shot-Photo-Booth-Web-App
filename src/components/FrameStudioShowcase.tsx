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
    <article className="w-[235px] shrink-0 snap-start sm:w-[250px]">
      <Link
        href={`/booth?frame=${encodeURIComponent(tpl.slug)}`}
        className="group relative block bg-white transition duration-300 hover:-translate-y-2 hover:shadow-elevated"
      >
        <div className="relative overflow-hidden bg-stone/55 p-4">
          <span
            aria-hidden
            className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-white text-xs text-ink opacity-0 shadow-card transition duration-200 group-hover:opacity-100"
          >
            ↗
          </span>
          <div className="mx-auto w-[76%] overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.02]">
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
        </div>
        <div className="border border-t-0 border-hairline bg-white px-4 py-4 text-center">
          <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-taupe">2×4 Dual Strip</p>
          <h3 className="mt-1 truncate text-xs font-bold uppercase tracking-[0.14em] text-ink">{tpl.name}</h3>
          <div className="mx-auto my-2 h-px w-6 bg-ink/25 transition-all duration-200 group-hover:w-10 group-hover:bg-ink" />
          <p className="text-[11px] text-ink/55">{FILTER_LABELS[tpl.defaultFilterPreset]}</p>
        </div>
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
    const card = el.querySelector('article')?.clientWidth ?? 250;
    el.scrollBy({ left: dir * (card + 24) * 1.4, behavior: 'smooth' });
  };

  return (
    <section id="frame-studio" className="scroll-mt-20 border-b border-hairline bg-white py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Header inspired by Reference #5 ("Explorers"): bold left title + refined pill outline CTA on right */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">frame studio · curated strips &amp; 4r prints</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              Choose or Upload <span className="italic font-normal text-espresso">Your Frame</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/booth?frame=custom_upload"
              className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-white px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink transition hover:border-ink hover:bg-ink hover:text-cream"
            >
              Upload Custom PNG
              <span aria-hidden>↗</span>
            </Link>
          </div>
        </div>

        {/* Classic Themes Elevated Carousel (Reference #5 layout with outlined left & solid right arrows) */}
        <div className="mt-10 flex items-center gap-3 md:mt-12 md:gap-5">
          <button
            type="button"
            aria-label="Previous frames"
            onClick={() => go(-1)}
            disabled={edge.start}
            className="hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/20 bg-white text-sm text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-25 sm:grid"
          >
            ←
          </button>
          <div
            ref={scroller}
            onScroll={measure}
            className="no-scrollbar -mx-5 flex flex-1 snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 py-6 sm:mx-0 sm:gap-6 sm:px-2"
          >
            {CLASSIC_THEME_LIST.map((t) => (
              <article key={t.id} className="w-[66vw] max-w-[245px] shrink-0 snap-start sm:w-[240px]">
                <Link
                  href={`/booth?frame=${t.id}`}
                  className="group relative block bg-white transition duration-300 hover:-translate-y-2 hover:shadow-elevated"
                >
                  <div className="relative overflow-hidden bg-stone/55 p-4">
                    <span
                      aria-hidden
                      className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-white text-xs text-ink opacity-0 shadow-card transition duration-200 group-hover:opacity-100"
                    >
                      ↗
                    </span>
                    <div className="mx-auto w-[76%] overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.02]">
                      <SampleStrip themeId={t.id} scale={0.22} />
                    </div>
                  </div>
                  <div className="border border-t-0 border-hairline bg-white px-4 py-4 text-center">
                    <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-taupe">2×4 Dual Strip</p>
                    <h3 className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-ink">{t.name}</h3>
                    <div className="mx-auto my-2 h-px w-6 bg-ink/25 transition-all duration-200 group-hover:w-10 group-hover:bg-ink" />
                    <p className="text-[11px] text-ink/55">{FILTER_LABELS[t.defaultFilter]}</p>
                  </div>
                </Link>
              </article>
            ))}
            {dynamicTemplates.map((tpl) => (
              <DynamicSampleCard key={tpl.id} tpl={tpl} />
            ))}
          </div>
          <button
            type="button"
            aria-label="Next frames"
            onClick={() => go(1)}
            disabled={edge.end}
            className="hidden h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-sm text-cream shadow-card transition hover:bg-espresso disabled:cursor-not-allowed disabled:opacity-25 sm:grid"
          >
            →
          </button>
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/40 sm:hidden">
          Swipe to browse →
        </p>

        {/* Studio Print Layouts Grid (A, B, C, D, F, J, L×2) — Taped Polaroid Proof Sheets */}
        <div className="mt-16 border-t border-hairline pt-14">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">studio print layouts · 6×2 &amp; 4r</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="font-display text-2xl font-semibold sm:text-3xl">
                  6×2 Strips &amp; 6×4 (4R) Prints
                </h3>
                <span className="font-script text-xl text-taupe">click any print to shoot</span>
              </div>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">
              Layouts A · B · C · D · F · J · L (2 Frames)
            </p>
          </div>

          <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pt-4 pb-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {STUDIO_LAYOUT_LIST.map((t, i) => {
              const m = getLayoutManifest(t.id);
              const isLandscape = m.orientation === 'landscape';
              return (
                <article
                  key={t.id}
                  className={`${isLandscape ? 'w-[76vw] max-w-[310px]' : 'w-[62vw] max-w-[245px]'} shrink-0 snap-start sm:w-auto sm:max-w-none`}
                >
                  <Link
                    href={`/booth?frame=${t.id}`}
                    className="polaroid group flex h-full flex-col p-3 pb-5 hover:-translate-y-1.5 hover:shadow-elevated"
                  >
                    <span
                      aria-hidden
                      className={`washi-tape w-14 ${i % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}
                    />
                    <div className="relative grid flex-1 place-items-center bg-stone/50 p-4">
                      <span
                        aria-hidden
                        className="absolute right-2.5 top-2.5 z-20 grid h-7 w-7 place-items-center rounded-full bg-white text-[11px] text-ink opacity-0 shadow-card transition duration-200 group-hover:opacity-100"
                      >
                        ↗
                      </span>
                      <div className={`${isLandscape ? 'w-full' : 'w-[66%] sm:w-[70%]'} overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.02]`}>
                        <SampleStrip themeId={t.id} scale={isLandscape ? 0.2 : 0.22} />
                      </div>
                    </div>
                    <div className="mt-3.5 text-center">
                      <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-taupe">{m.sizeLabel}</p>
                      <h4 className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-ink">{t.name}</h4>
                      <p className="mt-1 text-[11px] leading-snug text-ink/55">{t.tagline}</p>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/40 sm:hidden">
            Swipe to see all 7 layouts →
          </p>
        </div>
      </div>
    </section>
  );
}
