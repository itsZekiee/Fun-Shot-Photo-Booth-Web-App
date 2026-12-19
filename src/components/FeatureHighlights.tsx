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
    <section id="features" className="scroll-mt-20 border-b border-hairline bg-white py-20 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">studio toolkit · built for duos</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.06] sm:text-4xl md:text-5xl">
              Everything inside the <em className="font-normal">booth</em>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink/65">
            Designed so long-distance friends can line up poses cleanly, style their strip down to the font, and export share-ready files in seconds.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1: Interactive Ghost Pose-Matching Guide */}
          <article className="flex flex-col justify-between rounded-3xl border border-hairline bg-cream/65 p-6 shadow-card sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-hairline bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/70">
                  Pose-Matching Viewfinder
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-pop">Interactive Preview</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Mirrored Ghost Guide for Seamless Duos
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink/65">
                When your friend opens your invite link, their live viewfinder layers a horizontally mirrored ghost of your locked shot so half-hearts, leaning shoulders, and eye-lines match on the first try.
              </p>
            </div>

            {/* Mini interactive ghost overlay demo */}
            <div className="mt-6 rounded-2xl border border-hairline bg-white p-4 shadow-inner sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                {/* Left: Person 1 Locked */}
                <div className="relative overflow-hidden rounded-xl border border-hairline bg-ink/[0.04] p-3">
                  <span className="inline-block rounded-full bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">
                    L1 · Locked
                  </span>
                  <div className="mt-2 flex h-28 items-center justify-center sm:h-32">
                    <svg viewBox="0 0 120 120" className="h-24 w-24 text-ink/85" fill="none" aria-hidden>
                      <circle cx="52" cy="38" r="16" stroke="currentColor" strokeWidth="2.5" />
                      <path d="M26 98c4-20 15-30 28-30 10 0 21 6 31 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M84 56c8-9 22-8 24 4 2 10-8 19-24 28" stroke="#FF3B6B" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* Right: Person 2 Live + Ghost Overlay */}
                <div className="relative overflow-hidden rounded-xl border border-ink/20 bg-ink/[0.03] p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-block rounded-full bg-pop px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">
                      R1 · Live Cam
                    </span>
                    <span className="font-mono text-[9px] text-ink/55">Ghost {ghostOpacity}%</span>
                  </div>
                  <div className="relative mt-2 flex h-28 items-center justify-center sm:h-32">
                    {/* Mirrored ghost guide layer */}
                    <svg
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute h-24 w-24 -scale-x-100 text-pop transition-opacity duration-150"
                      style={{ opacity: ghostOpacity / 100 }}
                      fill="none"
                      aria-hidden
                    >
                      <circle cx="52" cy="38" r="16" stroke="currentColor" strokeWidth="2.5" strokeDasharray="4 3" />
                      <path d="M26 98c4-20 15-30 28-30 10 0 21 6 31 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 3" />
                      <path d="M84 56c8-9 22-8 24 4 2 10-8 19-24 28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                    {/* Person 2 matching pose */}
                    <svg viewBox="0 0 120 120" className="relative h-24 w-24 text-ink/85" fill="none" aria-hidden>
                      <circle cx="68" cy="38" r="16" stroke="currentColor" strokeWidth="2.5" />
                      <path d="M94 98c-4-20-15-30-28-30-10 0-21 6-31 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M36 56c-8-9-22-8-24 4-2 10 8 19 24 28" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-hairline pt-3">
                <label htmlFor="ghost-demo-slider" className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/65">
                  Try ghost opacity
                </label>
                <input
                  id="ghost-demo-slider"
                  type="range"
                  min={0}
                  max={60}
                  value={ghostOpacity}
                  onChange={(e) => setGhostOpacity(Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-ink"
                />
                <span className="w-9 text-right font-mono text-[11px] font-semibold text-ink">{ghostOpacity}%</span>
              </div>
            </div>
          </article>

          {/* Card 2: Custom PNG Upload & Bundled Typography */}
          <article className="flex flex-col justify-between rounded-3xl border border-hairline bg-cream/65 p-6 shadow-card sm:p-8 lg:col-span-5">
            <div>
              <span className="rounded-full border border-hairline bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/70">
                Custom Frames &amp; Type
              </span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Your Own PNG + 7 Studio Fonts
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/65">
                Upload any transparent PNG or WebP frame up to 8 MB, switch between cutout and border modes, and customize header/footer captions with size, color, and alignment controls.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-hairline bg-white p-4 shadow-inner">
              <div className="rounded-xl border border-dashed border-ink/20 bg-cream/70 px-4 py-5 text-center">
                <p
                  className="truncate text-2xl text-ink transition-all sm:text-[26px]"
                  style={{ fontFamily: FONT_STYLE_MAP[activeFont] }}
                >
                  memories, framed
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/45">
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
                    className="chip px-2.5 py-1 text-[11px]"
                  >
                    {font}
                  </button>
                ))}
              </div>
              <Link
                href="/booth?frame=custom_upload"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink underline underline-offset-4 transition hover:text-pop"
              >
                Upload a transparent PNG frame →
              </Link>
            </div>
          </article>

          {/* Card 3: In-Browser PNG / JPG / MP4 + Song Snippet */}
          <article className="flex flex-col justify-between rounded-3xl border border-hairline bg-cream/65 p-6 shadow-card sm:p-8 lg:col-span-5">
            <div>
              <span className="rounded-full border border-hairline bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/70">
                Client-Side Export
              </span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                PNG, JPG &amp; MP4 With Music
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/65">
                Attach a song snippet and render crisp print-ready PNG/JPG strips or H.264 MP4 animated reels directly in your browser—no watermarks and no server rendering queue.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {[
                ['PNG', 'Lossless 1200×3200'],
                ['JPG', 'Fast Social Share'],
                ['MP4', 'Animated + Audio'],
              ].map(([fmt, desc]) => (
                <div key={fmt} className="rounded-2xl border border-hairline bg-white p-3.5 text-center shadow-card">
                  <p className="font-mono text-sm font-bold tracking-wider text-ink">.{fmt}</p>
                  <p className="mt-1 text-[11px] leading-snug text-ink/55">{desc}</p>
                </div>
              ))}
            </div>
          </article>

          {/* Card 4: 6 Built-in Filters + Print Layouts */}
          <article className="flex flex-col justify-between rounded-3xl border border-hairline bg-cream/65 p-6 shadow-card sm:p-8 lg:col-span-7">
            <div>
              <span className="rounded-full border border-hairline bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/70">
                Color &amp; Print Formats
              </span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                6 Curated Filters Across Strips &amp; 4R Prints
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink/65">
                Keep natural tones, switch to moody high-contrast B&amp;W, or warm things up with Soft Rosy Glow. Every filter bakes cleanly onto 2×4 dual strips, 6×2 photo strips, and 6×4 (4R) print layouts.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {FILTER_IDS.map((id) => (
                <div
                  key={id}
                  className="flex items-center gap-3 rounded-2xl border border-hairline bg-white px-3.5 py-3 shadow-card"
                >
                  <span
                    aria-hidden
                    className={`h-7 w-7 shrink-0 rounded-full border border-ink/10 bg-gradient-to-br ${FILTER_SWATCHES[id]}`}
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
