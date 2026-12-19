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
    <article className="w-[230px] shrink-0 snap-start sm:w-[244px]">
      <Link
        href={`/booth?frame=${encodeURIComponent(tpl.slug)}`}
        className="group block border border-hairline bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-fiji/50 hover:shadow-card"
      >
        <div className="mx-auto w-[76%] overflow-hidden bg-mist p-2 shadow-card transition duration-300 group-hover:scale-[1.02]">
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
        <div className="mt-5 text-center">
          <p className="font-sans text-[9px] uppercase tracking-[0.26em] text-fiji">Community Frame</p>
          <h3 className="mt-1.5 truncate font-sans text-xs font-medium uppercase tracking-[0.18em] text-ink">
            {tpl.name}
          </h3>
          <p className="mt-1 text-[11px] text-taupe">{FILTER_LABELS[tpl.defaultFilterPreset]}</p>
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
    const card = el.querySelector('article')?.clientWidth ?? 244;
    el.scrollBy({ left: dir * (card + 20) * 1.4, behavior: 'smooth' });
  };

  return (
    <section id="frame-studio" className="scroll-mt-20 border-y border-hairline bg-mist py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-10">
        {/* Clean Fiji centered header */}
        <div className="mx-auto max-w-xl text-center">
          <p className="eyebrow">Curated Templates</p>
          <h2 className="mt-2.5 font-sans text-lg font-normal uppercase tracking-[0.28em] text-ink sm:text-xl">
            Frame Studio
          </h2>
          <p className="mt-4 text-xs leading-[1.9] text-taupe sm:text-[13px]">
            Select any classic 2×4 strip theme, upload your own transparent PNG overlay, or shoot print-ready 6×2 and 4R layouts.
          </p>
        </div>

        {/* Classic Themes Carousel */}
        <div className="mt-12 flex items-center gap-3 md:gap-6">
          <button
            type="button"
            aria-label="Previous frames"
            onClick={() => go(-1)}
            disabled={edge.start}
            className="hidden p-2 text-base text-ink/55 transition hover:text-fiji disabled:cursor-not-allowed disabled:opacity-20 sm:block"
          >
            ←
          </button>
          <div
            ref={scroller}
            onScroll={measure}
            className="no-scrollbar -mx-5 flex flex-1 snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 py-3 sm:mx-0 sm:px-0"
          >
            {CLASSIC_THEME_LIST.map((t) => (
              <article key={t.id} className="w-[66vw] max-w-[240px] shrink-0 snap-start sm:w-[238px]">
                <Link
                  href={`/booth?frame=${t.id}`}
                  className="group block border border-hairline bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-fiji/50 hover:shadow-card"
                >
                  <div className="mx-auto w-[76%] overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.02]">
                    <SampleStrip themeId={t.id} scale={0.22} />
                  </div>
                  <div className="mt-5 text-center">
                    <p className="font-sans text-[9px] uppercase tracking-[0.26em] text-fiji">2×4 Dual Strip</p>
                    <h3 className="mt-1.5 font-sans text-xs font-medium uppercase tracking-[0.18em] text-ink">
                      {t.name}
                    </h3>
                    <div className="mx-auto my-2.5 h-px w-6 bg-hairline transition-all duration-200 group-hover:w-10 group-hover:bg-fiji" />
                    <p className="text-[11px] text-taupe">{FILTER_LABELS[t.defaultFilter]}</p>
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
            className="hidden p-2 text-base text-ink/55 transition hover:text-fiji disabled:cursor-not-allowed disabled:opacity-20 sm:block"
          >
            →
          </button>
        </div>
        <p className="mt-2 text-center font-sans text-[10px] uppercase tracking-[0.24em] text-taupe sm:hidden">
          Swipe to browse →
        </p>

        {/* Studio Print Layouts (6×2 & 4R Prints) */}
        <div id="studio-prints" className="mt-20 scroll-mt-24 border-t border-hairline pt-16">
          <div className="text-center">
            <p className="eyebrow">Print-Ready Formats</p>
            <h3 className="mt-2.5 font-sans text-base font-normal uppercase tracking-[0.28em] text-ink sm:text-lg">
              6×2 Strips &amp; 6×4 (4R) Prints
            </h3>
            <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-taupe">
              Layouts A · B · C · D · F · J · L (2 Frames)
            </p>
          </div>

          <div className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {STUDIO_LAYOUT_LIST.map((t) => {
              const m = getLayoutManifest(t.id);
              const isLandscape = m.orientation === 'landscape';
              return (
                <article
                  key={t.id}
                  className={`${isLandscape ? 'w-[76vw] max-w-[300px]' : 'w-[62vw] max-w-[235px]'} shrink-0 snap-start sm:w-auto sm:max-w-none`}
                >
                  <Link
                    href={`/booth?frame=${t.id}`}
                    className="group flex h-full flex-col border border-hairline bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-fiji/50 hover:shadow-card"
                  >
                    <div className="grid flex-1 place-items-center bg-mist p-4">
                      <div className={`${isLandscape ? 'w-full' : 'w-[68%] sm:w-[72%]'} overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.02]`}>
                        <SampleStrip themeId={t.id} scale={isLandscape ? 0.2 : 0.22} />
                      </div>
                    </div>
                    <div className="mt-4 text-center">
                      <p className="font-sans text-[9px] uppercase tracking-[0.24em] text-fiji">{m.sizeLabel}</p>
                      <h4 className="mt-1 font-sans text-xs font-medium uppercase tracking-[0.16em] text-ink">
                        {t.name}
                      </h4>
                      <p className="mt-1.5 text-[11px] leading-snug text-taupe">{t.tagline}</p>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link href="/booth?frame=custom_upload" className="fiji-outline-btn">
              Upload Custom PNG Frame
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
