'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CUSTOM_FONTS, FILTER_CSS, FILTER_IDS, FILTER_LABELS, type FilterId } from '@/lib/ids';

const FONT_STYLE_MAP: Record<string, string> = {
  'Playfair Display': 'var(--font-playfair), Georgia, serif',
  Montserrat: 'var(--font-montserrat), sans-serif',
  'Courier Prime': 'var(--font-courier-prime), monospace',
  Poppins: 'var(--font-poppins), sans-serif',
  'Space Mono': 'var(--font-space-mono), monospace',
  Pacifico: 'var(--font-pacifico), cursive',
  Inter: 'var(--font-inter), sans-serif',
};

const FILTER_SWATCHES: Record<FilterId, string> = {
  natural: 'from-[#f4d7c4] via-[#d9b29c] to-[#8c6b58]',
  bw_classic: 'from-[#e5e5e5] via-[#8c8c8c] to-[#262626]',
  bw_contrast: 'from-[#ffffff] via-[#525252] to-[#0a0a0a]',
  vibrant_pop: 'from-[#ff4d7d] via-[#ffb703] to-[#14b8a6]',
  rosy_glow: 'from-[#ffd6e0] via-[#ff8fa3] to-[#c9184a]',
  cool_flash: 'from-[#dbeafe] via-[#60a5fa] to-[#2563eb]',
};

const WAVE_BARS = [38, 72, 54, 92, 66, 84, 46, 98, 62, 78, 42, 88, 56, 70, 44];

export function FeatureHighlights() {
  const [ghostOpacity, setGhostOpacity] = useState(40);
  const [activeFont, setActiveFont] = useState<(typeof CUSTOM_FONTS)[number]>('Playfair Display');
  const [activeFilter, setActiveFilter] = useState<FilterId>('vibrant_pop');

  return (
    <section id="features" className="scroll-mt-20 bg-cream pt-20 pb-24 md:pt-28 md:pb-28">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Centered joyful editorial intro */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#DBEAFE] px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#1D4ED8]">
            Studio Toolkit · Built for Duos
          </span>
          <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.06] text-ink sm:text-4xl md:text-5xl">
            Visuals That Feel <em className="font-normal text-pop">Handcrafted</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink/70">
            Play with the real tools built into every booth—pose-matching ghost viewfinder, custom fonts, in-browser MP4 reels with music, and six film-inspired filters.
          </p>
        </div>

        {/* Vibrant color-coded interactive bento */}
        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1: Blush-Rose Studio Card with Dark Digital Viewfinder */}
          <article className="flex flex-col justify-between rounded-[28px] border border-[#F7C2D2] bg-gradient-to-br from-[#FFF0F5] via-[#FFE6EE] to-[#FFE0EA] p-6 shadow-card sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#D91656]">
                  01 · Pose-Matching Viewfinder
                </span>
                <span className="font-script text-xl text-pop">try the slider ↓</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Mirrored Ghost Guide for Seamless Duos
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">
                When your friend opens your invite link, their camera layers a horizontally mirrored ghost of your locked shot so half-hearts and eye-lines align cleanly.
              </p>
            </div>

            {/* Authentic dark camera LCD viewfinder */}
            <div className="mt-6 rounded-2xl border border-white/10 bg-midnight p-4 text-white shadow-soft sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.05] p-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-white">
                      L1 · Locked
                    </span>
                    <span className="font-mono text-[9px] text-white/45">01A</span>
                  </div>
                  <div className="mt-2 flex h-28 items-center justify-center sm:h-32">
                    <svg viewBox="0 0 120 120" className="h-24 w-24 text-white/90" fill="none" aria-hidden>
                      <circle cx="52" cy="38" r="16" stroke="currentColor" strokeWidth="2.4" />
                      <path d="M26 98c4-20 15-30 28-30 10 0 21 6 31 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M84 56c8-9 22-8 24 4 2 10-8 19-24 28" stroke="#FF2E63" strokeWidth="3.2" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-xl border border-pop/40 bg-white/[0.04] p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="rounded-full bg-pop px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-white">
                      R1 · Live Cam
                    </span>
                    <span className="font-mono text-[9px] text-[#FFD166]">{ghostOpacity}%</span>
                  </div>
                  <div className="relative mt-2 flex h-28 items-center justify-center sm:h-32">
                    <svg
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute h-24 w-24 -scale-x-100 text-[#FF4D7D] transition-opacity duration-150"
                      style={{ opacity: ghostOpacity / 100 }}
                      fill="none"
                      aria-hidden
                    >
                      <circle cx="52" cy="38" r="16" stroke="currentColor" strokeWidth="2.4" strokeDasharray="4 3" />
                      <path d="M26 98c4-20 15-30 28-30 10 0 21 6 31 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="4 3" />
                      <path d="M84 56c8-9 22-8 24 4 2 10-8 19-24 28" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                    </svg>
                    <svg viewBox="0 0 120 120" className="relative h-24 w-24 text-white/90" fill="none" aria-hidden>
                      <circle cx="68" cy="38" r="16" stroke="currentColor" strokeWidth="2.4" />
                      <path d="M94 98c-4-20-15-30-28-30-10 0-21 6-31 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M36 56c-8-9-22-8-24 4-2 10 8 19 24 28" stroke="#FFD166" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3">
                <label htmlFor="ghost-demo-slider" className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/70">
                  Ghost opacity
                </label>
                <input
                  id="ghost-demo-slider"
                  type="range"
                  min={0}
                  max={60}
                  value={ghostOpacity}
                  onChange={(e) => setGhostOpacity(Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-pop"
                />
                <span className="w-9 text-right font-mono text-[11px] font-bold text-[#FFD166]">{ghostOpacity}%</span>
              </div>
            </div>
          </article>

          {/* Card 2: Sunlit Marigold Card — Custom PNG & 7 Studio Fonts */}
          <article className="flex flex-col justify-between rounded-[28px] border border-[#F5D376] bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/75 p-6 shadow-card sm:p-8 lg:col-span-5">
            <div>
              <span className="rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#B45309]">
                02 · Custom Frames &amp; Fonts
              </span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Your Own PNG + 7 Studio Fonts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                Upload any transparent PNG or WebP frame (up to 8 MB), pick cutout or border mode, and style captions with live size, color, and alignment.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-[#EBC562] bg-white p-4 shadow-card">
              <div className="rounded-xl border border-dashed border-[#E2B548] bg-[#FFFDF5] px-4 py-5 text-center">
                <p
                  className="truncate text-2xl text-ink transition-all sm:text-[26px]"
                  style={{ fontFamily: FONT_STYLE_MAP[activeFont] }}
                >
                  memories, framed
                </p>
                <p className="mt-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#B45309]">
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
                    className="cursor-pointer rounded-full border border-ink/15 bg-cream px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-ink data-[on=true]:border-ink data-[on=true]:bg-ink data-[on=true]:text-white"
                  >
                    {font}
                  </button>
                ))}
              </div>
              <Link
                href="/booth?frame=custom_upload"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#B45309] underline decoration-[#B45309]/40 underline-offset-4 transition hover:text-ink hover:decoration-ink"
              >
                Upload transparent PNG →
              </Link>
            </div>
          </article>

          {/* Card 3: Midnight Obsidian Card — In-Browser PNG / JPG / MP4 + Music */}
          <article className="studio-grain flex flex-col justify-between rounded-[28px] border border-white/10 bg-midnight p-6 text-white shadow-soft sm:p-8 lg:col-span-5">
            <div>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFD166]">
                03 · Client-Side Export + Audio
              </span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">
                PNG, JPG &amp; MP4 With Music
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                Attach a Web Audio song snippet and export crisp print-ready strips or H.264 MP4 reels right in your browser—zero watermarks.
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-pop/35 bg-pop/15 px-3 py-4 text-center">
                  <p className="font-mono text-sm font-bold text-[#FF6B93]">.PNG</p>
                  <p className="mt-1 text-[10px] text-white/75">1200×3200</p>
                </div>
                <div className="rounded-2xl border border-marigold/35 bg-marigold/15 px-3 py-4 text-center">
                  <p className="font-mono text-sm font-bold text-[#FFD166]">.JPG</p>
                  <p className="mt-1 text-[10px] text-white/75">Fast Share</p>
                </div>
                <div className="rounded-2xl border border-[#60A5FA]/35 bg-[#2563EB]/20 px-3 py-4 text-center">
                  <p className="font-mono text-sm font-bold text-[#93C5FD]">.MP4</p>
                  <p className="mt-1 text-[10px] text-white/75">Reel + Song</p>
                </div>
              </div>

              {/* Stylized music waveform pill */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-pop text-[11px] text-white">♪</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/85">
                    Audio Track Ready
                  </span>
                </div>
                <div aria-hidden className="flex h-6 items-end gap-1">
                  {WAVE_BARS.map((h, idx) => (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-gradient-to-t from-pop to-[#FFD166]"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </article>

          {/* Card 4: Fresh Coastal Cobalt Card — Live Interactive Filter Preview */}
          <article className="flex flex-col justify-between rounded-[28px] border border-[#BFDBFE] bg-gradient-to-br from-[#EFF6FF] via-[#E4EFFF] to-[#DBEAFE] p-6 shadow-card sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
                  04 · 6 Curated Film Filters
                </span>
                <span className="font-script text-xl text-[#1D4ED8]">tap any filter to preview</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Darkroom Tones Across Strips &amp; 4R Prints
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">
                Keep natural tones, switch to moody high-contrast B&amp;W, or warm things up with Soft Rosy Glow—baked cleanly onto every strip and 4R print.
              </p>
            </div>

            <div className="mt-6 grid items-center gap-4 sm:grid-cols-[0.95fr_1.05fr]">
              {/* Live CSS filter preview card */}
              <div className="overflow-hidden rounded-2xl border border-white bg-white p-2.5 shadow-card">
                <div
                  className="relative flex h-36 items-end overflow-hidden rounded-xl p-3 transition-all duration-300"
                  style={{
                    filter: FILTER_CSS[activeFilter],
                    background:
                      'linear-gradient(135deg, #FF758F 0%, #FFB703 48%, #38BDF8 100%)',
                  }}
                >
                  <div
                    aria-hidden
                    className="absolute right-4 top-4 h-12 w-12 rounded-full bg-white/85 blur-[1px]"
                  />
                  <div
                    aria-hidden
                    className="absolute -bottom-6 left-4 h-24 w-24 rounded-full bg-[#1E1B4B]/70"
                  />
                  <div
                    aria-hidden
                    className="absolute -bottom-8 right-6 h-28 w-28 rounded-full bg-[#7C2D12]/65"
                  />
                  <span className="relative rounded-full bg-black/55 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-sm">
                    {FILTER_LABELS[activeFilter]}
                  </span>
                </div>
              </div>

              {/* Filter selector pills */}
              <div className="grid grid-cols-2 gap-2">
                {FILTER_IDS.map((id) => {
                  const isOn = activeFilter === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveFilter(id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                        isOn
                          ? 'border-ink bg-ink text-white shadow-card'
                          : 'border-white/90 bg-white/90 text-ink hover:border-[#2563EB]'
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`h-5 w-5 shrink-0 rounded-full border border-black/15 bg-gradient-to-br ${FILTER_SWATCHES[id]}`}
                      />
                      <span className="text-[11px] font-semibold leading-tight">{FILTER_LABELS[id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
