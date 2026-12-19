'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const SLIDES = [
  {
    image: '/images/fiji-hero-1.jpg',
    alt: 'Boutique photobooth studio interior with pleated linen curtains and sunlit teal wall',
    title: 'CAPTURE YOUR STORY',
    subtitle:
      'A free, open-source dual-column photobooth built for friends and long-distance duos capturing timeless moments together.',
    caption: 'FREE & OPEN SOURCE · NO LOGIN · PRIVATE INVITE LINKS · AUTO-CLEARS IN 48H',
  },
  {
    image: '/images/fiji-hero-2.jpg',
    alt: 'Two friends smiling at golden hour holding freshly printed photo booth strips',
    title: 'POSE-MATCH MILES APART',
    subtitle:
      'Shoot your side, send a private invite link, and line up every pose side-by-side with an easy on-screen pose preview.',
    caption: 'LIVE POSE PREVIEW · 6×2 STRIPS & 4R PRINTS · SAVE PHOTOS, VIDEOS & MUSIC',
  },
];

const INTERVAL_MS = 5500;

export function Hero() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  const slide = SLIDES[index];

  return (
    <section
      aria-label="Hero showcase"
      className="relative flex min-h-[68vh] w-full items-center justify-center overflow-hidden bg-[#1D4A4F] text-white sm:min-h-[76vh] lg:min-h-[82vh]"
    >
      {/* Full-bleed automatically crossfading editorial photography */}
      {SLIDES.map((s, i) => {
        const isActive = i === index;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={s.image}
            src={s.image}
            alt={s.alt}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-1000 ease-in-out ${
              isActive ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
            }`}
          />
        );
      })}

      {/* Delicate dark gradient scrim for crisp white typography */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/20 to-black/35"
      />

      {/* Centered airy Fiji typography & minimalist CTAs */}
      <div className="relative z-10 mx-auto max-w-3xl px-8 text-center sm:px-14">
        <div className="grid">
          {SLIDES.map((s, i) => (
            <div
              key={s.title}
              aria-hidden={i !== index}
              className={`col-start-1 row-start-1 transition-opacity duration-700 ${
                i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              {i === index ? (
                <h1 className="font-sans text-2xl font-normal uppercase tracking-[0.26em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.22)] sm:text-4xl md:text-[2.65rem] md:leading-[1.2]">
                  {s.title}
                </h1>
              ) : (
                <p className="font-sans text-2xl font-normal uppercase tracking-[0.26em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.22)] sm:text-4xl md:text-[2.65rem] md:leading-[1.2]">
                  {s.title}
                </p>
              )}
              <p className="mx-auto mt-5 max-w-xl text-xs font-normal leading-[1.9] text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.25)] sm:text-sm">
                {s.subtitle}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link href="/booth" className="fiji-white-btn min-w-[190px] bg-white text-ink hover:border-fiji hover:bg-fiji hover:text-white">
            Start Booth
          </Link>
          <Link href="/booth?frame=custom_upload" className="fiji-white-btn min-w-[190px]">
            Upload Frame
          </Link>
        </div>

        <div className="mt-5">
          <a
            href="#join-booth"
            className="inline-block font-sans text-[10px] uppercase tracking-[0.24em] text-white/85 underline decoration-white/45 underline-offset-4 transition hover:text-white hover:decoration-white"
          >
            Have an invite link? Join a friend
          </a>
        </div>
      </div>

      {/* Subtle slide indicators + Fiji signature bottom micro-caption */}
      <div className="absolute bottom-5 left-1/2 z-10 flex w-full -translate-x-1/2 flex-col items-center gap-3 px-6">
        <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.image}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-0.5 transition-all duration-500 ${
                i === index ? 'w-8 bg-white' : 'w-4 bg-white/40 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
        <p className="text-center font-sans text-[9px] font-medium uppercase tracking-[0.3em] text-white/90 sm:text-[10px]">
          {slide.caption}
        </p>
      </div>
    </section>
  );
}
