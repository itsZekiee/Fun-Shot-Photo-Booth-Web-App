import Link from 'next/link';
import { SampleStrip } from './StripCanvas';

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-hairline bg-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 md:grid-cols-[1.05fr_0.95fr] md:px-10 md:py-24">
        {/* Left column: Editorial serif headline + dark pill CTA + secondary custom frame CTA */}
        <div>
          <p className="eyebrow">free &amp; open-source dual-column photobooth</p>
          <h1 className="mt-5 font-display text-[clamp(3.1rem,6.5vw,5.4rem)] font-semibold leading-[1.02] tracking-[-0.02em] text-ink">
            Capture Your Story, <span className="italic font-normal">Frame by Frame</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-ink/70">
            Shoot four poses on the left, send your friend an instant <strong className="font-semibold text-ink">funshot</strong> invite, and watch them match every pose side-by-side on the right. Built for friends and long-distance duos — completely free &amp; open source.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3.5">
            <Link href="/booth" className="pill-btn px-9 py-4">
              Start Booth
              <span aria-hidden>→</span>
            </Link>
            <Link href="/booth?frame=custom_upload" className="ghost-btn px-7 py-4">
              Upload Custom Frame
            </Link>
          </div>
        </div>

        {/* Right column: Overlapping editorial collage with 2x4 strip + floating candid cards */}
        <div className="relative mx-auto flex min-h-[470px] w-full max-w-[460px] items-center justify-center sm:min-h-[540px]">
          <div aria-hidden className="absolute inset-x-6 inset-y-4 rounded-[32px] border border-hairline bg-white shadow-card" />

          <div
            className="floaty absolute -left-2 top-8 z-10 w-28 -rotate-[7deg] rounded-2xl border border-hairline bg-white p-2 shadow-soft sm:-left-6 sm:w-36"
            style={{ ['--r' as string]: '-7deg' }}
          >
            <div className="overflow-hidden rounded-lg">
              <SampleStrip themeId="retro_35mm" scale={0.18} />
            </div>
            <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-widest text-ink/55">Retro 35mm</p>
          </div>

          <div className="relative z-20 w-44 overflow-hidden rounded-[6px] border border-hairline bg-white p-1.5 shadow-soft sm:w-52">
            <SampleStrip themeId="torn_paper_bw" scale={0.3} className="rounded-[3px]" />
          </div>

          <div
            className="floaty absolute -right-2 bottom-10 z-10 w-28 rotate-[6deg] rounded-2xl border border-hairline bg-white p-2 shadow-soft sm:-right-6 sm:w-36"
            style={{ ['--r' as string]: '6deg', animationDelay: '-3s' }}
          >
            <div className="overflow-hidden rounded-lg">
              <SampleStrip themeId="valentines" scale={0.18} />
            </div>
            <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-widest text-ink/55">Valentines</p>
          </div>
        </div>
      </div>
    </section>
  );
}
