'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLayoutManifest } from '@/lib/frames/geometry';
import { CLASSIC_THEME_LIST, STUDIO_LAYOUT_LIST } from '@/lib/frames/themes';
import { FILTER_LABELS, type DynamicFrameTemplate } from '@/lib/ids';
import { useSingleImage } from '@/lib/client/useImages';
import { SampleStrip } from './StripCanvas';

const TAPE_CLASSES = ['tape-coral', 'tape-gold', 'tape-teal', 'tape-cobalt'];

function DynamicSampleCard({ tpl }: { tpl: DynamicFrameTemplate }) {
  const overlayImg = useSingleImage(tpl.overlayImageUrl);
  return (
    <article className="w-[238px] shrink-0 snap-start sm:w-[252px]">
      <Link
        href={`/booth?frame=${encodeURIComponent(tpl.slug)}`}
        className="group relative block overflow-hidden rounded-3xl border border-hairline bg-white shadow-card transition duration-300 hover:-translate-y-2 hover:border-pop/50 hover:shadow-elevated"
      >
        <div
          className="relative overflow-hidden p-5"
          style={{
            background: `linear-gradient(145deg, ${tpl.defaultBgColor}33 0%, #FFF5F8 100%)`,
          }}
        >
          <span
            aria-hidden
            className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-pop text-xs font-bold text-white opacity-0 shadow-glow transition duration-200 group-hover:opacity-100"
          >
            ↗
          </span>
          <div className="mx-auto w-[74%] overflow-hidden rounded-[4px] shadow-polaroid transition duration-300 group-hover:scale-[1.03]">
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
        <div className="bg-white px-4 py-4 text-center">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-pop">Community Frame</p>
          <h3 className="mt-1 truncate text-sm font-bold text-ink">{tpl.name}</h3>
          <div className="mx-auto my-2 h-0.5 w-6 rounded-full bg-pop/35 transition-all duration-200 group-hover:w-10 group-hover:bg-pop" />
          <p className="text-[11px] text-ink/60">{FILTER_LABELS[tpl.defaultFilterPreset]}</p>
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
    const card = el.querySelector('article')?.clientWidth ?? 252;
    el.scrollBy({ left: dir * (card + 24) * 1.4, behavior: 'smooth' });
  };

  return (
    <section id="frame-studio" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Bold editorial header with vibrant coral accents */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFE4EC] px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#D91656]">
              Frame Studio · Strips &amp; 4R Prints
            </span>
            <h2 className="mt-3.5 font-display text-3xl font-semibold leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              Choose Your Vibe or{' '}
              <span className="italic font-normal text-pop">Upload Your Own</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/booth?frame=custom_upload"
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-cream px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink transition hover:border-pop hover:bg-pop hover:text-white hover:shadow-glow"
            >
              Upload Custom PNG
              <span aria-hidden>↗</span>
            </Link>
          </div>
        </div>

        {/* Classic Themes Carousel — each card lit by its own authentic swatch palette */}
        <div className="mt-10 flex items-center gap-3 md:mt-12 md:gap-5">
          <button
            type="button"
            aria-label="Previous frames"
            onClick={() => go(-1)}
            disabled={edge.start}
            className="hidden h-12 w-12 shrink-0 place-items-center rounded-full border border-ink/20 bg-white text-base text-ink transition hover:border-pop hover:text-pop disabled:cursor-not-allowed disabled:opacity-25 sm:grid"
          >
            ←
          </button>
          <div
            ref={scroller}
            onScroll={measure}
            className="no-scrollbar -mx-5 flex flex-1 snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 py-6 sm:mx-0 sm:gap-6 sm:px-2"
          >
            {CLASSIC_THEME_LIST.map((t) => (
              <article key={t.id} className="w-[68vw] max-w-[250px] shrink-0 snap-start sm:w-[248px]">
                <Link
                  href={`/booth?frame=${t.id}`}
                  className="group relative block overflow-hidden rounded-3xl border border-hairline bg-white shadow-card transition duration-300 hover:-translate-y-2.5 hover:border-ink/30 hover:shadow-elevated"
                >
                  <div
                    className="relative overflow-hidden p-5"
                    style={{
                      background: `linear-gradient(145deg, ${t.swatch[0]}55 0%, ${t.swatch[1]}35 100%)`,
                    }}
                  >
                    <span
                      aria-hidden
                      className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-white opacity-0 shadow-card transition duration-200 group-hover:bg-pop group-hover:opacity-100"
                    >
                      ↗
                    </span>
                    <div className="mx-auto w-[74%] overflow-hidden rounded-[4px] shadow-polaroid transition duration-300 group-hover:scale-[1.03]">
                      <SampleStrip themeId={t.id} scale={0.22} />
                    </div>
                  </div>
                  <div className="bg-white px-4 py-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 rounded-full border border-ink/15"
                        style={{ backgroundColor: t.swatch[0] }}
                      />
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 rounded-full border border-ink/15"
                        style={{ backgroundColor: t.swatch[1] }}
                      />
                      <span className="ml-1 font-mono text-[9px] uppercase tracking-[0.2em] text-ink/55">
                        2×4 Strip
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-ink">{t.name}</h3>
                    <div className="mx-auto my-2 h-0.5 w-6 rounded-full bg-ink/15 transition-all duration-200 group-hover:w-10 group-hover:bg-pop" />
                    <p className="text-[11px] text-ink/60">{FILTER_LABELS[t.defaultFilter]}</p>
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
            className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-ink text-base text-white shadow-card transition hover:bg-pop disabled:cursor-not-allowed disabled:opacity-25 sm:grid"
          >
            →
          </button>
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/45 sm:hidden">
          Swipe to browse →
        </p>

        {/* Studio Print Layouts on a warm sunlit apricot-blush studio mat */}
        <div className="mt-16 rounded-[32px] border border-[#F6D5DF] bg-gradient-to-br from-[#FFF1EA] via-[#FFF6F2] to-[#FCE7EF] p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#B45309] shadow-sm">
                New · Studio Print Layouts
              </span>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  6×2 Strips &amp; 6×4 (4R) Prints
                </h3>
                <span className="font-script text-2xl text-pop">click any print to shoot</span>
              </div>
            </div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/55">
              Layouts A · B · C · D · F · J · L (2 Frames)
            </p>
          </div>

          <div className="no-scrollbar -mx-2 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-2 pt-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {STUDIO_LAYOUT_LIST.map((t, i) => {
              const m = getLayoutManifest(t.id);
              const isLandscape = m.orientation === 'landscape';
              const tapeTone = TAPE_CLASSES[i % TAPE_CLASSES.length];
              return (
                <article
                  key={t.id}
                  className={`${isLandscape ? 'w-[76vw] max-w-[310px]' : 'w-[64vw] max-w-[248px]'} shrink-0 snap-start sm:w-auto sm:max-w-none`}
                >
                  <Link
                    href={`/booth?frame=${t.id}`}
                    className="polaroid group flex h-full flex-col rounded-sm p-3 pb-5 hover:-translate-y-2 hover:shadow-elevated"
                  >
                    <span
                      aria-hidden
                      className={`washi-tape ${tapeTone} w-14 ${i % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}
                    />
                    <div className="relative grid flex-1 place-items-center bg-gradient-to-br from-[#FBF8F3] to-[#F3EDE6] p-4">
                      <span
                        aria-hidden
                        className="absolute right-2.5 top-2.5 z-20 grid h-7 w-7 place-items-center rounded-full bg-pop text-[11px] font-bold text-white opacity-0 shadow-glow transition duration-200 group-hover:opacity-100"
                      >
                        ↗
                      </span>
                      <div className={`${isLandscape ? 'w-full' : 'w-[66%] sm:w-[70%]'} overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.03]`}>
                        <SampleStrip themeId={t.id} scale={isLandscape ? 0.2 : 0.22} />
                      </div>
                    </div>
                    <div className="mt-3.5 text-center">
                      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-pop">{m.sizeLabel}</p>
                      <h4 className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-ink">{t.name}</h4>
                      <p className="mt-1 text-[11px] leading-snug text-ink/60">{t.tagline}</p>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/45 sm:hidden">
            Swipe to see all 7 layouts →
          </p>
        </div>
      </div>
    </section>
  );
}
