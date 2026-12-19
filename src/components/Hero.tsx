import Link from 'next/link';
import { SampleStrip } from './StripCanvas';
import { TornPaperEdge } from './TornPaperEdge';

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-10 pb-14 sm:pt-16 sm:pb-20 md:grid-cols-[1.06fr_0.94fr] md:gap-14 md:px-10 md:pt-20 md:pb-24">
        {/* Left column: Quiet luxury editorial typography + tactile CTAs */}
        <div>
          <p className="eyebrow">free &amp; open-source · dual-column photobooth</p>
          <h1 className="mt-4 font-display text-[clamp(2.65rem,6.3vw,5.25rem)] font-semibold leading-[1.02] tracking-[-0.02em] text-ink sm:mt-5">
            Capture Your Story,{' '}
            <span className="italic font-normal text-espresso">Frame by Frame</span>
          </h1>
          <p className="mt-3 font-script text-2xl text-taupe sm:text-[1.7rem]">
            two friends, one synchronized strip — even miles apart
          </p>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/70 sm:text-base">
            Shoot your poses on the left, send your friend an instant{' '}
            <strong className="font-semibold text-ink">funshot</strong> invite, and watch them match every pose side-by-side. Complete with 6×2 strips, 4R print layouts, custom PNG frames &amp; in-browser MP4 export.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <Link href="/booth" className="editorial-btn min-h-[50px] w-full px-9 sm:w-auto">
              Start Booth
              <span aria-hidden>→</span>
            </Link>
            <Link href="/booth?frame=custom_upload" className="editorial-outline-btn min-h-[50px] w-full px-7 sm:w-auto">
              Upload Custom Frame
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-taupe">
            <a
              href="#join-booth"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink/80 underline decoration-ink/30 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              Have an invite link? Join a friend ↓
            </a>
            <span aria-hidden className="hidden text-ink/25 sm:inline">•</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">
              No login · Auto-deletes in 48h
            </span>
          </div>
        </div>

        {/* Right column: Washi-taped Polaroid scrapbook collage inspired by analog photo studios */}
        <div className="relative mx-auto flex min-h-[390px] w-full max-w-[380px] items-center justify-center sm:min-h-[540px] sm:max-w-[490px]">
          {/* Subtle linen paper backing board */}
          <div
            aria-hidden
            className="absolute inset-x-4 inset-y-4 border border-hairline bg-stone/65 shadow-card sm:inset-x-6 sm:inset-y-5"
          />

          {/* Handwritten script callout top-right */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-1 right-2 z-30 flex items-center gap-1 text-taupe sm:right-6 sm:top-0"
          >
            <span className="font-script text-xl -rotate-6 sm:text-2xl">real-time pose match</span>
            <svg viewBox="0 0 36 28" fill="none" className="h-6 w-7 translate-y-2 text-taupe/75">
              <path d="M2 4 C 14 4, 24 10, 26 24 M 21 19 L 26 25 L 31 18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Left taped Polaroid */}
          <Link
            href="/booth?frame=retro_35mm"
            className="polaroid floaty absolute left-0 top-10 z-10 w-[108px] -rotate-[7deg] hover:z-30 hover:scale-[1.03] sm:-left-4 sm:w-[152px]"
            style={{ ['--r' as string]: '-7deg' }}
          >
            <span className="washi-tape w-12 sm:w-14" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="retro_35mm" scale={0.18} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/70 sm:text-[9px]">
              Retro 35mm
            </p>
          </Link>

          {/* Center hero taped Polaroid */}
          <Link
            href="/booth?frame=torn_paper_bw"
            className="polaroid relative z-20 w-[156px] rotate-[1deg] p-3 pb-7 hover:-translate-y-1 hover:rotate-0 sm:w-[222px] sm:p-3.5 sm:pb-8"
          >
            <span className="washi-tape -rotate-1" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="torn_paper_bw" scale={0.3} />
            </div>
            <div className="mt-2.5 flex items-center justify-between px-0.5">
              <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-ink/75 sm:text-[9px]">
                Torn Paper B&amp;W
              </span>
              <span className="font-script text-sm text-taupe sm:text-base">duo #01</span>
            </div>
          </Link>

          {/* Right taped Polaroid */}
          <Link
            href="/booth?frame=valentines"
            className="polaroid floaty absolute bottom-7 right-0 z-10 w-[108px] rotate-[6deg] hover:z-30 hover:scale-[1.03] sm:-right-4 sm:bottom-10 sm:w-[152px]"
            style={{ ['--r' as string]: '6deg', animationDelay: '-3s' }}
          >
            <span className="washi-tape w-12 rotate-3 sm:w-14" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="valentines" scale={0.18} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/70 sm:text-[9px]">
              Valentines
            </p>
          </Link>
        </div>
      </div>

      {/* Tactile torn paper transition into the warm stone TrustStrip */}
      <TornPaperEdge fill="#ECE7E0" />
    </section>
  );
}
