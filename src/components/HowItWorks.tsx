import { SampleStrip } from './StripCanvas';

const steps = [
  ['01', 'Host shoots Left Column (L1–L4)', 'Capture your four poses on the left side with a live frame cutout, countdown timer, and instant per-shot retakes.'],
  ['02', 'Instant email invite & link unlock', 'Once all four left shots are locked in, your private /b/ invite unlocks—copy the link or send an automated funshot invite email to your friend.'],
  ['03', 'Friend joins & pose-matches Right Column (R1–R4)', 'Your friend sees your locked poses side-by-side with a horizontally mirrored ghost guide and opacity slider to line up half-hearts and eye-lines cleanly.'],
  ['04', 'Download PNG/JPG/MP4 + Song & share to gallery', 'Customize fonts, attach a Web Audio song snippet, export lossless PNG/JPG/MP4 in-browser, and optionally feature your strip in the Community Gallery.'],
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-b border-hairline bg-cream py-24">
      <div className="mx-auto grid max-w-7xl gap-16 px-5 md:grid-cols-[1.15fr_0.85fr] md:px-10">
        <div>
          <p className="eyebrow">the process · 01 — 04</p>
          <h2 className="mt-3 max-w-md font-display text-4xl font-semibold leading-[1.06] md:text-5xl">
            Two friends, <em className="font-normal">one</em> synchronized strip.
          </h2>
          <ol className="mt-12 divide-y divide-hairline border-y border-hairline">
            {steps.map(([n, t, d]) => (
              <li key={n} className="grid grid-cols-[3.2rem_1fr] gap-4 py-6 md:grid-cols-[4.5rem_1fr]">
                <span className="font-display text-3xl text-ink/35 md:text-4xl">{n}</span>
                <div>
                  <h3 className="text-base font-semibold text-ink md:text-lg">{t}</h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink/65">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative mx-auto flex min-h-[420px] w-full max-w-sm items-center justify-center md:max-w-none">
          <div className="absolute left-[4%] top-4 w-[44%] -rotate-[7deg] rounded-xl border border-hairline bg-white p-1.5 shadow-soft md:left-[8%]">
            <SampleStrip themeId="torn_paper_bw" scale={0.28} />
          </div>
          <div className="absolute right-[2%] top-16 w-[46%] rotate-[6deg] rounded-xl border border-hairline bg-white p-1.5 shadow-soft md:right-[6%]">
            <SampleStrip themeId="y2k_chrome" scale={0.28} />
          </div>
          <div className="invisible aspect-[3/8] w-[44%]" />
          <p className="absolute bottom-0 left-1/2 w-full -translate-x-1/2 text-center font-mono text-[11px] uppercase tracking-[0.24em] text-ink/50">
            L1–L4 + R1–R4 · 1200 × 3200
          </p>
        </div>
      </div>
    </section>
  );
}
