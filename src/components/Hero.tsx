import Link from 'next/link';
import { SampleStrip } from './StripCanvas';
import { TornPaperEdge } from './TornPaperEdge';

export function Hero() {
  return (
    <section className="studio-grain relative overflow-hidden bg-midnight text-white">
      {/* Dramatic studio spotlight glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-8 h-96 w-96 rounded-full bg-pop/25 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[-6rem] top-[-4rem] h-[28rem] w-[28rem] rounded-full bg-marigold/20 blur-[130px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-10 right-[22%] h-80 w-80 rounded-full bg-cobalt/25 blur-[120px]"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pt-12 pb-16 sm:pt-16 sm:pb-20 md:grid-cols-[1.06fr_0.94fr] md:gap-14 md:px-10 md:pt-20 md:pb-24">
        {/* Left column: Dramatic cinema typography + glowing shutter CTAs */}
        <div>
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.07] px-4 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-pop shadow-[0_0_10px_#FF2E63] animate-pulse" aria-hidden />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/90">
              Free &amp; Open-Source Dual Photobooth
            </span>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.75rem,6.5vw,5.4rem)] font-semibold leading-[1.01] tracking-[-0.02em] text-white sm:mt-6">
            Capture Your Story,{' '}
            <span className="bg-gradient-to-r from-[#FF4D7D] via-[#FF8A5B] to-[#FFD166] bg-clip-text italic font-normal text-transparent">
              Frame by Frame
            </span>
          </h1>

          <p className="mt-3 font-script text-2xl text-[#FFD166] sm:text-[1.75rem]">
            two friends, one synchronized strip — even miles apart
          </p>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
            Shoot your poses on the left, send your friend an instant{' '}
            <strong className="font-semibold text-white">funshot</strong> invite, and watch them match every pose side-by-side. Complete with 6×2 strips, 4R prints, custom PNG frames &amp; in-browser MP4 export.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <Link href="/booth" className="editorial-btn min-h-[52px] w-full px-9 sm:w-auto">
              Start Booth
              <span aria-hidden>→</span>
            </Link>
            <Link
              href="/booth?frame=custom_upload"
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-ink sm:w-auto"
            >
              Upload Custom Frame
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-white/10 pt-5 text-xs">
            <a
              href="#join-booth"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFD166] underline decoration-[#FFD166]/40 underline-offset-4 transition hover:text-white hover:decoration-white"
            >
              Have a /b/ invite link? Join a friend ↓
            </a>
            <span aria-hidden className="hidden text-white/25 sm:inline">•</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">
              1200×3200 HD · 7 Fonts · MP4 + Music
            </span>
          </div>
        </div>

        {/* Right column: Lit studio Polaroid collage with colorful washi tape & analog badges */}
        <div className="relative mx-auto flex min-h-[410px] w-full max-w-[390px] items-center justify-center sm:min-h-[550px] sm:max-w-[500px]">
          {/* Subtle glass viewfinder backdrop */}
          <div
            aria-hidden
            className="absolute inset-x-3 inset-y-4 rounded-[32px] border border-white/15 bg-gradient-to-br from-white/[0.09] via-white/[0.04] to-transparent backdrop-blur-sm sm:inset-x-5 sm:inset-y-5"
          />

          {/* Viewfinder corner brackets */}
          <span aria-hidden className="pointer-events-none absolute left-7 top-8 h-5 w-5 border-l-2 border-t-2 border-marigold/70 sm:left-9 sm:top-9" />
          <span aria-hidden className="pointer-events-none absolute right-7 top-8 h-5 w-5 border-r-2 border-t-2 border-marigold/70 sm:right-9 sm:top-9" />
          <span aria-hidden className="pointer-events-none absolute bottom-8 left-7 h-5 w-5 border-b-2 border-l-2 border-pop/70 sm:bottom-9 sm:left-9" />
          <span aria-hidden className="pointer-events-none absolute bottom-8 right-7 h-5 w-5 border-b-2 border-r-2 border-pop/70 sm:bottom-9 sm:right-9" />

          {/* Floating studio sticker badge top-right */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-1 right-3 z-30 rotate-3 rounded-full bg-marigold px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink shadow-card sm:right-6 sm:top-1"
          >
            ★ Live Ghost Pose Match
          </div>

          {/* Left taped Polaroid (Gold washi tape) */}
          <Link
            href="/booth?frame=retro_35mm"
            className="polaroid floaty absolute left-0 top-12 z-10 w-[112px] -rotate-[8deg] hover:z-30 hover:scale-[1.04] sm:-left-3 sm:w-[154px]"
            style={{ ['--r' as string]: '-8deg' }}
          >
            <span className="washi-tape tape-gold w-12 sm:w-14" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="retro_35mm" scale={0.18} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/80 sm:text-[9px]">
              Retro 35mm
            </p>
          </Link>

          {/* Center hero taped Polaroid (Coral washi tape) */}
          <Link
            href="/booth?frame=pop_art"
            className="polaroid relative z-20 w-[162px] rotate-[1.5deg] p-3 pb-7 hover:-translate-y-1.5 hover:rotate-0 sm:w-[224px] sm:p-3.5 sm:pb-8"
          >
            <span className="washi-tape tape-coral -rotate-1" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="pop_art" scale={0.3} />
            </div>
            <div className="mt-2.5 flex items-center justify-between px-0.5">
              <span className="font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink sm:text-[9px]">
                Pop Art Strip
              </span>
              <span className="font-script text-sm text-pop sm:text-base">duo #01</span>
            </div>
          </Link>

          {/* Right taped Polaroid (Cobalt washi tape) */}
          <Link
            href="/booth?frame=valentines"
            className="polaroid floaty absolute bottom-7 right-0 z-10 w-[112px] rotate-[7deg] hover:z-30 hover:scale-[1.04] sm:-right-3 sm:bottom-10 sm:w-[154px]"
            style={{ ['--r' as string]: '7deg', animationDelay: '-3s' }}
          >
            <span className="washi-tape tape-cobalt w-12 rotate-3 sm:w-14" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="valentines" scale={0.18} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/80 sm:text-[9px]">
              Valentines
            </p>
          </Link>

          {/* Floating bottom-left sticker */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-2 left-4 z-30 -rotate-3 rounded-full border border-white/20 bg-pop px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white shadow-glow sm:bottom-3 sm:left-6"
          >
            PNG · JPG · MP4
          </div>
        </div>
      </div>

      {/* Crisp torn-paper rip transitioning into sunlit ivory */}
      <TornPaperEdge fill="#FFFDF8" />
    </section>
  );
}
