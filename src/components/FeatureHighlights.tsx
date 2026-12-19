'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CUSTOM_FONTS, FILTER_IDS, FILTER_LABELS } from '@/lib/ids';

const FONT_STYLE_MAP: Record<string, string> = {
  'Playfair Display': 'var(--font-playfair), Georgia, serif',
  Montserrat: 'var(--font-montserrat), sans-serif',
  'Courier Prime': 'var(--font-courier-prime), monospace',
  Poppins: 'var(--font-poppins), sans-serif',
  'Space Mono': 'var(--font-space-mono), monospace',
  Pacifico: 'var(--font-pacifico), cursive',
  Inter: 'var(--font-inter), sans-serif',
};

const FILTER_SWATCHES: Record<string, string> = {
  natural: 'from-[#f4d7c4] via-[#d9b29c] to-[#8c6b58]',
  bw_classic: 'from-[#e5e5e5] via-[#8c8c8c] to-[#262626]',
  bw_contrast: 'from-[#ffffff] via-[#525252] to-[#0a0a0a]',
  vibrant_pop: 'from-[#ff6b8b] via-[#ffb347] to-[#4ecdc4]',
  rosy_glow: 'from-[#fce1e4] via-[#f4acb7] to-[#b56576]',
  cool_flash: 'from-[#e0f2fe] via-[#93c5fd] to-[#3b82f6]',
};

export function FeatureHighlights() {
  const [ghostOpacity, setGhostOpacity] = useState(38);
  const [activeFont, setActiveFont] = useState<(typeof CUSTOM_FONTS)[number]>('Playfair Display');

  return (
    <section id="features" className="scroll-mt-20 bg-white pt-20 pb-24 md:pt-28 md:pb-28">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Centered quiet-luxury editorial header inspired by References #2 & #6 */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">studio toolkit · built for duos</p>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.06] text-ink sm:text-4xl md:text-5xl">
            Visuals That Feel <em className="font-normal text-espresso">Handcrafted</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink/65">
            Every detail inside the booth is built so long-distance friends can align poses effortlessly, style captions down to the typeface, and save print-grade keepsakes right from the browser.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <span aria-hidden className="h-px w-8 bg-ink/20" />
            <Link
              href="/booth"
              className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-ink transition hover:text-taupe"
            >
              Open the Booth →
            </Link>
            <span aria-hidden className="h-px w-8 bg-ink/20" />
          </div>
        </div>

        {/* Clean architectural monograph bento */}
        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1: Interactive Ghost Pose-Matching Viewfinder */}
          <article className="flex flex-col justify-between border border-hairline bg-cream/65 p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-taupe">
                  01 · Pose-Matching Viewfinder
                </span>
                <span className="font-script text-lg text-pop">try the slider ↓</span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Mirrored Ghost Guide for Seamless Duos
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink/65">
                When your friend opens your invite link, their camera overlays a horizontally mirrored ghost of your locked shot so half-hearts, hand-offs, and eye-lines line up naturally.
              </p>
            </div>

            <div className="mt-6 border border-hairline bg-white p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                {/* Left: Person 1 Locked */}
                <div className="relative overflow-hidden border border-hairline bg-stone/45 p-3">
                  <div className="flex items-center justify-between">
                    <span className="bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-cream">
                      L1 · Locked
                    </span>
                    <span className="font-mono text-[9px] text-taupe">01A</span>
                  </div>
                  <div className="mt-2 flex h-28 items-center justify-center sm:h-32">
                    <svg viewBox="0 0 120 120" className="h-24 w-24 text-ink/85" fill="none" aria-hidden>
                      <circle cx="52" cy="38" r="16" stroke="currentColor" strokeWidth="2.2" />
                      <path d="M26 98c4-20 15-30 28-30 10 0 21 6 31 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      <path d="M84 56c8-9 22-8 24 4 2 10-8 19-24 28" stroke="#FF3B6B" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* Right: Person 2 Live + Ghost Overlay */}
                <div className="relative overflow-hidden border border-ink/25 bg-stone/30 p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="bg-espresso px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-cream">
                      R1 · Live Cam
                    </span>
                    <span className="font-mono text-[9px] text-taupe">01B · {ghostOpacity}%</span>
                  </div>
                  <div className="relative mt-2 flex h-28 items-center justify-center sm:h-32">
                    <svg
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute h-24 w-24 -scale-x-100 text-pop transition-opacity duration-150"
                      style={{ opacity: ghostOpacity / 100 }}
                      fill="none"
                      aria-hidden
                    >
                      <circle cx="52" cy="38" r="16" stroke="currentColor" strokeWidth="2.2" strokeDasharray="4 3" />
                      <path d="M26 98c4-20 15-30 28-30 10 0 21 6 31 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="4 3" />
                      <path d="M84 56c8-9 22-8 24 4 2 10-8 19-24 28" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                    <svg viewBox="0 0 120 120" className="relative h-24 w-24 text-ink/85" fill="none" aria-hidden>
                      <circle cx="68" cy="38" r="16" stroke="currentColor" strokeWidth="2.2" />
                      <path d="M94 98c-4-20-15-30-28-30-10 0-21 6-31 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      <path d="M36 56c-8-9-22-8-24 4-2 10 8 19 24 28" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-hairline pt-3">
                <label htmlFor="ghost-demo-slider" className="font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
                  Ghost opacity
                </label>
                <input
                  id="ghost-demo-slider"
                  type="range"
                  min={0}
                  max={60}
                  value={ghostOpacity}
                  onChange={(e) => setGhostOpacity(Number(e.target.value))}
                  className="h-1 flex-1 cursor-pointer accent-espresso"
                />
                <span className="w-9 text-right font-mono text-[11px] font-bold text-ink">{ghostOpacity}%</span>
              </div>
            </div>
          </article>

          {/* Card 2: Custom PNG Upload & Bundled Typography Specimen */}
          <article className="flex flex-col justify-between border border-hairline bg-cream/65 p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="border-b border-hairline pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-taupe">
                  02 · Custom Frames &amp; Type Specimen
                </span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Your Own PNG + 7 Studio Fonts
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/65">
                Drop in any transparent PNG or WebP frame (up to 8 MB), toggle cutout or border mode, and set custom headers and footers with full size, color, and alignment control.
              </p>
            </div>

            <div className="mt-6 border border-hairline bg-white p-4">
              <div className="border border-dashed border-ink/20 bg-cream/70 px-4 py-5 text-center">
                <p
                  className="truncate text-2xl text-ink transition-all sm:text-[26px]"
                  style={{ fontFamily: FONT_STYLE_MAP[activeFont] }}
                >
                  memories, framed
                </p>
                <div className="mx-auto my-2 h-px w-8 bg-ink/20" />
                <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-taupe">
                  {activeFont} · 24–72px
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {CUSTOM_FONTS.map((font) => (
                  <button
                    key={font}
                    type="button"
                    data-on={activeFont === font}
                    onClick={() => setActiveFont(font)}
                    className="cursor-pointer border border-hairline bg-cream/60 px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-ink/50 data-[on=true]:border-ink data-[on=true]:bg-ink data-[on=true]:text-cream"
                  >
                    {font}
                  </button>
                ))}
              </div>
              <Link
                href="/booth?frame=custom_upload"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink underline decoration-ink/30 underline-offset-4 transition hover:decoration-ink"
              >
                Upload transparent PNG →
              </Link>
            </div>
          </article>

          {/* Card 3: Print-Lab Export Spec */}
          <article className="flex flex-col justify-between border border-hairline bg-cream/65 p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="border-b border-hairline pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-taupe">
                  03 · In-Browser Print Lab
                </span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                PNG, JPG &amp; MP4 With Music
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/65">
                Attach a Web Audio song snippet and export crisp print-ready strips or H.264 MP4 animated reels directly in your browser—zero watermarks, zero server queue.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 divide-x divide-hairline border border-hairline bg-white">
              {[
                ['PNG', 'Lossless 1200×3200'],
                ['JPG', 'Instant Social'],
                ['MP4', 'Reel + Audio'],
              ].map(([fmt, desc]) => (
                <div key={fmt} className="px-3 py-4 text-center">
                  <p className="font-display text-lg font-semibold italic text-ink">.{fmt}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-taupe">{desc}</p>
                </div>
              ))}
            </div>
          </article>

          {/* Card 4: Darkroom Film Filters */}
          <article className="flex flex-col justify-between border border-hairline bg-cream/65 p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="border-b border-hairline pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-taupe">
                  04 · Darkroom Color &amp; Formats
                </span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                6 Curated Filters Across Strips &amp; 4R Prints
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink/65">
                Keep natural light, switch to moody high-contrast monochrome, or add Soft Rosy Glow—baked cleanly onto 2×4 strips, 6×2 strips, and 6×4 (4R) layouts.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {FILTER_IDS.map((id) => (
                <div
                  key={id}
                  className="flex items-center gap-3 border border-hairline bg-white px-3.5 py-3"
                >
                  <span
                    aria-hidden
                    className={`h-6 w-6 shrink-0 rounded-full border border-ink/15 bg-gradient-to-br ${FILTER_SWATCHES[id]}`}
                  />
                  <span className="text-xs font-medium leading-tight text-ink">{FILTER_LABELS[id]}</span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
