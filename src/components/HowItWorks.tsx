'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SampleStrip } from './StripCanvas';

const STEPS = [
  {
    num: '01',
    shortLabel: 'Host shoots left',
    title: 'Shoot your Left Column (L1–L4)',
    body: 'Capture four poses on the left side with a live frame cutout, countdown timer, and instant per-shot retakes—no sign-up required.',
    badge: 'L1 – L4 · Live Frame Cutout',
    kind: 'photo' as const,
    image: '/images/fiji-spotlight.jpg',
    alt: 'Photographer holding a 35mm film camera and freshly printed photo booth strip in a sunlit studio',
    cta: { label: 'Start Shooting', href: '/booth' },
  },
  {
    num: '02',
    shortLabel: 'Invite a friend',
    title: 'Unlock a private /b/ invite link',
    body: 'Lock in your four shots to generate a private invite link—copy it or send an automated funshot invite email valid for 48 hours.',
    badge: 'Private /b/ Link · Auto-Expires in 48h',
    kind: 'invite' as const,
    themeId: 'retro_35mm' as const,
    cta: { label: 'Browse Frames', href: '/#frame-studio' },
  },
  {
    num: '03',
    shortLabel: 'Match poses live',
    title: 'Pose-match Right Column (R1–R4)',
    body: 'Your friend sees your locked poses side-by-side with a horizontally mirrored ghost guide and 0–60% opacity slider for clean alignment.',
    badge: 'Mirrored Ghost Guide · 0–60% Opacity',
    kind: 'ghost' as const,
    themeId: 'torn_paper_bw' as const,
    cta: { label: 'Try Ghost Slider', href: '/#features' },
  },
  {
    num: '04',
    shortLabel: 'Export & share',
    title: 'Export PNG, JPG & MP4 + Music',
    body: 'Customize captions across 7 fonts, attach a song snippet, render high-res exports in-browser, and optionally share to the gallery.',
    badge: '1200×3200 HD · PNG / JPG / MP4',
    kind: 'export' as const,
    themeId: 'valentines' as const,
    cta: { label: 'View Gallery', href: '/gallery' },
  },
];

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const step = STEPS[active];

  const prev = () => setActive((i) => (i === 0 ? STEPS.length - 1 : i - 1));
  const next = () => setActive((i) => (i === STEPS.length - 1 ? 0 : i + 1));

  return (
    <section id="how" className="scroll-mt-20 bg-white px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-5xl">
        {/* Clean Fiji centered header */}
        <div className="mx-auto max-w-xl text-center">
          <p className="eyebrow">The Process · 01 — 04</p>
          <h2 className="mt-2.5 font-sans text-lg font-normal uppercase tracking-[0.28em] text-ink sm:text-xl">
            How It Works
          </h2>
          <p className="mt-4 text-xs leading-[1.9] text-taupe sm:text-[13px]">
            Two friends, one synchronized photo strip—even miles apart. Follow four simple steps from first pose to final download.
          </p>
        </div>

        {/* All 4 steps visible on left + live studio preview stage on right */}
        <div className="mt-14 grid items-stretch gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
          {/* Interactive 4-step list */}
          <ol className="flex flex-col divide-y divide-hairline border-y border-hairline">
            {STEPS.map((s, idx) => {
              const isOn = idx === active;
              return (
                <li key={s.num} className="flex-1">
                  <button
                    type="button"
                    onClick={() => setActive(idx)}
                    aria-current={isOn ? 'step' : undefined}
                    className={`group relative flex h-full w-full items-start gap-5 px-4 py-6 text-left transition duration-200 sm:px-6 ${
                      isOn ? 'bg-mist' : 'bg-white hover:bg-mist/55'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`absolute bottom-0 left-0 top-0 w-[2px] transition-colors ${
                        isOn ? 'bg-fiji' : 'bg-transparent group-hover:bg-hairline'
                      }`}
                    />
                    <span
                      className={`font-mono text-xs tracking-[0.2em] pt-0.5 transition-colors ${
                        isOn ? 'font-bold text-fiji' : 'text-taupe/70 group-hover:text-ink'
                      }`}
                    >
                      {s.num}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3
                          className={`font-sans text-sm font-medium tracking-[0.02em] transition-colors sm:text-[15px] ${
                            isOn ? 'text-ink' : 'text-ink/80 group-hover:text-ink'
                          }`}
                        >
                          {s.title}
                        </h3>
                        <span
                          aria-hidden
                          className={`text-xs transition-transform duration-200 ${
                            isOn ? 'translate-x-0 text-fiji' : '-translate-x-1 text-taupe/40 group-hover:translate-x-0'
                          }`}
                        >
                          →
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-[1.85] text-taupe">{s.body}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Framed Fiji Studio Preview Stage */}
          <div className="flex flex-col justify-between border border-hairline bg-mist p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-hairline pb-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-fiji">
                Step {step.num} / 04
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous step"
                  className="grid h-8 w-8 place-items-center border border-hairline bg-white text-xs text-ink/70 transition hover:border-fiji hover:text-fiji"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next step"
                  className="grid h-8 w-8 place-items-center border border-hairline bg-white text-xs text-ink/70 transition hover:border-fiji hover:text-fiji"
                >
                  →
                </button>
              </div>
            </div>

            {/* Dynamic visual stage */}
            <div className="my-6 flex flex-1 flex-col items-center justify-center">
              {step.kind === 'photo' && (
                <div className="w-full max-w-[300px] border border-hairline bg-white p-3 shadow-card">
                  <div className="aspect-[3/4] overflow-hidden bg-mist">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={step.image}
                      alt={step.alt}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              )}

              {step.kind === 'invite' && (
                <div className="flex w-full max-w-[320px] flex-col items-center gap-4">
                  <div className="border border-hairline bg-white p-3 shadow-card">
                    <div className="w-[132px] overflow-hidden">
                      <SampleStrip themeId={step.themeId} scale={0.21} />
                    </div>
                  </div>
                  <div className="w-full border border-hairline bg-white px-4 py-3 text-center">
                    <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-fiji">
                      Private Invite Unlocked
                    </p>
                    <p className="mt-1 truncate font-mono text-xs text-ink">
                      funshot.app/b/duo-48h
                    </p>
                  </div>
                </div>
              )}

              {step.kind === 'ghost' && (
                <div className="flex w-full max-w-[320px] flex-col items-center gap-4">
                  <div className="border border-hairline bg-white p-3 shadow-card">
                    <div className="w-[136px] overflow-hidden">
                      <SampleStrip themeId={step.themeId} scale={0.21} />
                    </div>
                  </div>
                  <div className="grid w-full grid-cols-2 divide-x divide-hairline border border-hairline bg-white text-center">
                    <div className="px-3 py-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-taupe">Left</p>
                      <p className="mt-0.5 text-[11px] font-medium text-ink">L1–L4 Locked</p>
                    </div>
                    <div className="px-3 py-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-fiji">Right</p>
                      <p className="mt-0.5 text-[11px] font-medium text-ink">Ghost Match</p>
                    </div>
                  </div>
                </div>
              )}

              {step.kind === 'export' && (
                <div className="flex w-full max-w-[320px] flex-col items-center gap-4">
                  <div className="border border-hairline bg-white p-3 shadow-card">
                    <div className="w-[132px] overflow-hidden">
                      <SampleStrip themeId={step.themeId} scale={0.21} />
                    </div>
                  </div>
                  <div className="grid w-full grid-cols-3 divide-x divide-hairline border border-hairline bg-white text-center">
                    {['.PNG', '.JPG', '.MP4 ♪'].map((fmt) => (
                      <div key={fmt} className="px-2 py-2.5 font-mono text-[10px] tracking-[0.16em] text-ink">
                        {fmt}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-hairline pt-4 sm:flex-row">
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-taupe">
                {step.badge}
              </span>
              <Link
                href={step.cta.href}
                className="font-sans text-[10px] font-medium uppercase tracking-[0.24em] text-fiji underline decoration-fiji/35 underline-offset-4 transition hover:text-ink hover:decoration-ink"
              >
                {step.cta.label} →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
