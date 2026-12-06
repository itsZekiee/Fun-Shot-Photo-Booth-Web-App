'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { THEME_LIST } from '@/lib/frames/themes';
import { FILTER_LABELS, type DynamicFrameTemplate } from '@/lib/ids';
import { useSingleImage } from '@/lib/client/useImages';
import { SampleStrip } from './StripCanvas';

function DynamicSampleCard({ tpl }: { tpl: DynamicFrameTemplate }) {
  const overlayImg = useSingleImage(tpl.overlayImageUrl);
  return (
    <article className="w-[205px] shrink-0 snap-start sm:w-[225px]">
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
    'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline bg-white text-base text-ink shadow-card transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-30';

  return (
    <section id="frame-studio" className="scroll-mt-20 border-b border-hairline bg-white py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">frame studio · 1200 × 3200 px</p>
            <h2 className="mt-3 font-display text-4xl font-semibold md:text-5xl">Choose or Upload Your Frame</h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink/65">
            Pick one of our studio themes or upload your own transparent PNG overlay inside the booth.
          </p>
        </div>

        <div className="mt-10 flex items-center gap-3 md:gap-4">
          <button type="button" aria-label="Previous frames" className={arrow} onClick={() => go(-1)} disabled={edge.start}>
            ←
          </button>
          <div ref={scroller} onScroll={measure} className="no-scrollbar flex flex-1 snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth py-4">
            {THEME_LIST.map((t) => (
              <article key={t.id} className="w-[205px] shrink-0 snap-start sm:w-[225px]">
                <Link
                  href={`/booth?frame=${t.id}`}
                  className="group block w-full rounded-3xl border border-hairline bg-cream/40 p-4 text-left transition hover:-translate-y-1 hover:border-ink/45 hover:bg-cream"
                >
                  <div className="mx-auto w-full overflow-hidden rounded-[4px] shadow-card">
                    <SampleStrip themeId={t.id} scale={0.22} />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">{t.name}</h3>
                    <span className="text-xs text-ink/45 transition group-hover:translate-x-0.5 group-hover:text-ink">→</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink/55">2×4 Dual Strip • 1200×3200px</p>
                  <p className="mt-1.5 text-[11px] leading-snug text-ink/55">{FILTER_LABELS[t.defaultFilter]}</p>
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
      </div>
    </section>
  );
}
