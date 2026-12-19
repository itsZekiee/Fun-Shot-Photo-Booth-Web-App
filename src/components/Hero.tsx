import Link from 'next/link';
import { SampleStrip } from './StripCanvas';

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-hairline bg-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-10 sm:py-16 md:grid-cols-[1.05fr_0.95fr] md:gap-14 md:px-10 md:py-24">
        {/* Left column: Editorial serif headline + dark pill CTA + secondary custom frame CTA */}
        <div>
          <p className="eyebrow">free &amp; open-source dual-column photobooth</p>
          <h1 className="mt-4 font-display text-[clamp(2.55rem,6.5vw,5.4rem)] font-semibold leading-[1.03] tracking-[-0.02em] text-ink sm:mt-5">
            Capture Your Story, <span className="italic font-normal">Frame by Frame</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/70 sm:mt-6 sm:text-base">
            Shoot your poses on the left, send your friend an instant <strong className="font-semibold text-ink">funshot</strong> invite, and watch them match every pose side-by-side. Now with 6×2 strips &amp; 4R print layouts — completely free &amp; open source.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <Link href="/booth" className="pill-btn min-h-[50px] w-full px-9 py-4 sm:w-auto">
              Start Booth
              <span aria-hidden>→</span>
            </Link>
            <Link href="/booth?frame=custom_upload" className="ghost-btn min-h-[48px] w-full px-7 py-3.5 sm:w-auto">
              Upload Custom Frame
            </Link>
          </div>
        </div>

        {/* Right column: Overlapping editorial collage with 2x4 strip + floating candid cards */}
        <div className="relative mx-auto flex min-h-[370px] w-full max-w-[360px] items-center justify-center sm:min-h-[540px] sm:max-w-[460px]">
          <div aria-hidden className="absolute inset-x-4 inset-y-3 rounded-[28px] border border-hairline bg-white shadow-card sm:inset-x-6 sm:inset-y-4 sm:rounded-[32px]" />

          <div
            className="floaty absolute left-0 top-7 z-10 w-24 -rotate-[7deg] rounded-2xl border border-hairline bg-white p-1.5 shadow-soft sm:-left-6 sm:w-36 sm:p-2"
            style={{ ['--r' as string]: '-7deg' }}
          >
            <div className="overflow-hidden rounded-lg">
              <SampleStrip themeId="retro_35mm" scale={0.18} />
            </div>
            <p className="mt-1.5 text-center font-mono text-[8px] uppercase tracking-widest text-ink/55 sm:mt-2 sm:text-[9px]">Retro 35mm</p>
          </div>

          <div className="relative z-20 w-36 overflow-hidden rounded-[6px] border border-hairline bg-white p-1.5 shadow-soft sm:w-52">
            <SampleStrip themeId="torn_paper_bw" scale={0.3} className="rounded-[3px]" />
          </div>

          <div
            className="floaty absolute bottom-7 right-0 z-10 w-24 rotate-[6deg] rounded-2xl border border-hairline bg-white p-1.5 shadow-soft sm:-right-6 sm:bottom-10 sm:w-36 sm:p-2"
            style={{ ['--r' as string]: '6deg', animationDelay: '-3s' }}
          >
            <div className="overflow-hidden rounded-lg">
              <SampleStrip themeId="valentines" scale={0.18} />
            </div>
            <p className="mt-1.5 text-center font-mono text-[8px] uppercase tracking-widest text-ink/55 sm:mt-2 sm:text-[9px]">Valentines</p>
          </div>
        </div>
      </div>
    </section>
  );
}
