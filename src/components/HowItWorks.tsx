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
    <section id="how" className="scroll-mt-20 border-b border-hairline bg-cream py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 md:grid-cols-[1.12fr_0.88fr] md:px-10">
        <div>
          <p className="eyebrow">the process · 01 — 04</p>
          <h2 className="mt-3 max-w-md font-display text-3xl font-semibold leading-[1.06] sm:text-4xl md:text-5xl">
            Two friends, <em className="font-normal text-espresso">one</em> synchronized strip.
          </h2>
          <ol className="mt-10 divide-y divide-hairline border-y border-hairline md:mt-12">
            {steps.map(([n, t, d]) => (
              <li key={n} className="grid grid-cols-[3rem_1fr] gap-4 py-6 md:grid-cols-[4.5rem_1fr]">
                <span className="font-display text-3xl italic text-taupe/65 md:text-4xl">{n}</span>
                <div>
                  <h3 className="text-base font-semibold text-ink md:text-lg">{t}</h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink/65">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative mx-auto flex min-h-[430px] w-full max-w-sm items-center justify-center md:max-w-none">
          {/* Subtle architectural frame mat */}
          <div
            aria-hidden
            className="absolute inset-x-6 inset-y-8 border border-hairline bg-stone/55"
          />

          <p
            aria-hidden
            className="pointer-events-none absolute -top-1 left-6 z-30 font-script text-2xl -rotate-3 text-taupe"
          >
            matched side-by-side
          </p>

          <div className="polaroid absolute left-[3%] top-7 z-10 w-[47%] -rotate-[6deg] p-2.5 pb-6 hover:z-30 hover:rotate-0 md:left-[7%]">
            <span className="washi-tape w-12 -rotate-3" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="torn_paper_bw" scale={0.28} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/65">
              L1–L4 · Host
            </p>
          </div>

          <div className="polaroid absolute right-[2%] top-16 z-20 w-[49%] rotate-[5deg] p-2.5 pb-6 hover:z-30 hover:rotate-0 md:right-[5%]">
            <span className="washi-tape w-12 rotate-2" aria-hidden />
            <div className="overflow-hidden bg-cream">
              <SampleStrip themeId="y2k_chrome" scale={0.28} />
            </div>
            <p className="mt-2 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/65">
              R1–R4 · Friend
            </p>
          </div>

          <div className="invisible aspect-[3/8] w-[44%]" />

          <p className="absolute -bottom-2 left-1/2 w-full -translate-x-1/2 text-center font-mono text-[10px] uppercase tracking-[0.26em] text-taupe">
            L1–L4 + R1–R4 · 1200 × 3200 px
          </p>
        </div>
      </div>
    </section>
  );
}
