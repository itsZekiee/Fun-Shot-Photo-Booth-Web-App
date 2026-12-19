'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FILTER_CSS, type FilterId } from '@/lib/ids';

const FRIENDLY_FILTERS: { id: FilterId; name: string; note: string }[] = [
  { id: 'natural', name: 'Natural', note: 'Bright, clean & true to life' },
  { id: 'bw_classic', name: 'Classic B&W', note: 'Timeless vintage photobooth feel' },
  { id: 'rosy_glow', name: 'Warm Glow', note: 'Soft golden & rosy tones' },
  { id: 'vibrant_pop', name: 'Bright Pop', note: 'Crisp, lively & colorful' },
  { id: 'cool_flash', name: 'Cool Flash', note: 'Airy film-camera flash look' },
];

const HIGHLIGHTS = [
  {
    title: 'Pose Together From Anywhere',
    description:
      'Your friend sees a soft, see-through preview of your pose right on their screen—making it super easy to line up half-hearts, peace signs, or silly faces even miles apart.',
    tag: 'Phone & Laptop Friendly',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
  },
  {
    title: 'Make Every Strip Yours',
    description:
      'Add your own cute title, date, or inside joke in your favorite handwriting font—or upload your own custom frame design to make every photo strip truly one of a kind.',
    tag: 'Custom Text, Fonts & Frames',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    title: 'Save Photos, Videos & Music',
    description:
      'Download crisp photo strips ready to post or print, or save a fun mini video with a song attached. Your photos stay private and clear out automatically after 48 hours.',
    tag: 'Free · Private · Auto-Clears in 48h',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    ),
  },
];

export function FeatureHighlights() {
  const [selected, setSelected] = useState(FRIENDLY_FILTERS[0]);

  return (
    <section id="features" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-5 md:px-10">
        {/* Clean Fiji centered header */}
        <div className="mx-auto max-w-xl text-center">
          <p className="eyebrow">Why You&apos;ll Love It</p>
          <h2 className="mt-2.5 font-sans text-lg font-normal uppercase tracking-[0.28em] text-ink sm:text-xl">
            Made for Fun Moments
          </h2>
          <p className="mt-4 text-xs leading-[1.9] text-taupe sm:text-[13px]">
            Everything you need to snap, decorate, and share memories together—simple, playful, and completely free.
          </p>
        </div>

        {/* One simple, joyful interactive highlight: tap a filter to try the vibe */}
        <div className="mt-12 grid items-center gap-8 border border-hairline bg-mist p-6 sm:p-10 md:grid-cols-[1.05fr_0.95fr] md:gap-12">
          <div className="overflow-hidden border border-hairline bg-white p-2.5 shadow-card">
            <div className="relative aspect-[16/10] overflow-hidden bg-mist">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/fiji-hero-2.jpg"
                alt="Two friends smiling and holding printed photo strips"
                className="h-full w-full object-cover transition duration-300"
                style={{ filter: FILTER_CSS[selected.id] }}
              />
              <span className="absolute bottom-3 left-3 bg-white/90 px-3 py-1 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-ink">
                {selected.name}
              </span>
            </div>
          </div>

          <div className="text-center md:text-left">
            <p className="eyebrow text-fiji">Try a Filter</p>
            <h3 className="mt-2.5 font-display text-2xl font-normal text-ink sm:text-[1.7rem]">
              Pick your mood in one tap
            </h3>
            <p className="mt-3 text-xs leading-[1.9] text-taupe sm:text-[13px]">
              Go classic black &amp; white, keep it bright and natural, or add a warm sunlit glow. Tap any style below to preview the vibe.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
              {FRIENDLY_FILTERS.map((f) => {
                const isOn = selected.id === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelected(f)}
                    className={`border px-3.5 py-2 font-sans text-[11px] tracking-[0.06em] transition ${
                      isOn
                        ? 'border-fiji bg-fiji text-white'
                        : 'border-hairline bg-white text-ink hover:border-ink/40'
                    }`}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>

            <p className="mt-3.5 text-[11px] italic text-taupe">{selected.note}</p>
          </div>
        </div>

        {/* 3 clean, human-friendly benefit cards */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <article
              key={item.title}
              className="flex flex-col justify-between border border-hairline bg-white p-7 transition duration-200 hover:border-fiji/45 hover:shadow-card"
            >
              <div>
                <span
                  aria-hidden
                  className="grid h-10 w-10 place-items-center border border-hairline bg-mist text-fiji"
                >
                  {item.icon}
                </span>
                <h3 className="mt-5 font-sans text-sm font-medium tracking-[0.03em] text-ink sm:text-[15px]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-xs leading-[1.9] text-taupe">
                  {item.description}
                </p>
              </div>
              <p className="mt-6 border-t border-hairline pt-4 font-sans text-[10px] uppercase tracking-[0.22em] text-fiji">
                {item.tag}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href="/booth" className="fiji-btn">
            Try the Booth Free →
          </Link>
        </div>
      </div>
    </section>
  );
}
