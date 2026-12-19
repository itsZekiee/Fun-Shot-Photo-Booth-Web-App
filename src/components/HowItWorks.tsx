import { SampleStrip } from './StripCanvas';

const steps = [
  [
    '01',
    'Host shoots Left Column (L1–L4)',
    'Capture your four poses on the left side with a live frame cutout, countdown timer, and instant per-shot retakes.',
  ],
  [
    '02',
    'Instant email invite & link unlock',
    'Once all four left shots are locked in, your private /b/ invite unlocks—copy the link or send an automated funshot invite email to your friend.',
  ],
  [
    '03',
    'Friend joins & pose-matches Right Column (R1–R4)',
    'Your friend sees your locked poses side-by-side with a horizontally mirrored ghost guide and opacity slider to line up half-hearts and eye-lines cleanly.',
  ],
  [
    '04',
    'Download PNG/JPG/MP4 + Song & share to gallery',
    'Customize fonts, attach a Web Audio song snippet, export lossless PNG/JPG/MP4 in-browser, and optionally feature your strip in the Community Gallery.',
  ],
];

export function HowItWorks() {
  return (
    <section
      id="how"
      className="studio-grain relative scroll-mt-20 overflow-hidden bg-tealStudio py-20 text-white md:py-28"
    >
      {/* Atmospheric emerald & golden-hour studio accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#14B8A6]/20 blur-[110px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 right-10 h-96 w-96 rounded-full bg-marigold/15 blur-[120px]"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 md:grid-cols-[1.12fr_0.88fr] md:px-10">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#5EEAD4]">
            The Process · 01 — 04
          </span>
          <h2 className="mt-4 max-w-md font-display text-3xl font-semibold leading-[1.06] text-white sm:text-4xl md:text-5xl">
            Two friends, <em className="font-normal text-[#FFD166]">one</em> synchronized strip.
          </h2>
          <ol className="mt-10 divide-y divide-white/15 border-y border-white/15 md:mt-12">
            {steps.map(([n, t, d]) => (
              <li key={n} className="grid grid-cols-[3rem_1fr] gap-4 py-6 md:grid-cols-[4.5rem_1fr]">
                <span className="font-display text-3xl italic text-[#FFD166] md:text-4xl">{n}</span>
                <div>
                  <h3 className="text-base font-semibold text-white md:text-lg">{t}</h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-white/75">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative mx-auto flex min-h-[440px] w-full max-w-sm items-center justify-center md:max-w-none">
          <div
            aria-hidden
            className="absolute inset-x-4 inset-y-6 rounded-[32px] border border-white/15 bg-white/[0.06] backdrop-blur-sm"
          />

          <p
            aria-hidden
            className="pointer-events-none absolute -top-1 left-6 z-30 rounded-full bg-[#FFD166] px-4 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink shadow-card -rotate-2"
          >
            Synced in 60 seconds
          </p>

          <div className="polaroid absolute left-[3%] top-9 z-10 w-[47%] -rotate-[6deg] p-2.5 pb-6 hover:z-30 hover:rotate-0 md:left-[7%]">
            <span className="washi-tape tape-coral w-12 -rotate-3" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="torn_paper_bw" scale={0.28} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/75">
              L1–L4 · Host
            </p>
          </div>

          <div className="polaroid absolute right-[2%] top-16 z-20 w-[49%] rotate-[5deg] p-2.5 pb-6 hover:z-30 hover:rotate-0 md:right-[5%]">
            <span className="washi-tape tape-gold w-12 rotate-2" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="y2k_chrome" scale={0.28} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/75">
              R1–R4 · Friend
            </p>
          </div>

          <div className="invisible aspect-[3/8] w-[44%]" />

          <p className="absolute -bottom-2 left-1/2 w-full -translate-x-1/2 text-center font-mono text-[10px] uppercase tracking-[0.26em] text-[#5EEAD4]">
            L1–L4 + R1–R4 · 1200 × 3200 px
          </p>
        </div>
      </div>
    </section>
  );
}
