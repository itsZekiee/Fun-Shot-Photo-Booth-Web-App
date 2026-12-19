'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { SampleStrip } from './StripCanvas';

function extractInviteSlug(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/b\/([a-zA-Z0-9_-]+)/);
  if (match?.[1]) return match[1];
  const cleaned = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  return /^[a-zA-Z0-9_-]{3,80}$/.test(cleaned) ? cleaned : null;
}

export function ClosingCta() {
  const router = useRouter();
  const [inviteInput, setInviteInput] = useState('');
  const [error, setError] = useState('');

  function handleJoin(e: FormEvent) {
    e.preventDefault();
    const slug = extractInviteSlug(inviteInput);
    if (!slug) {
      setError('Paste a valid /b/ invite link or session code from your friend.');
      return;
    }
    setError('');
    router.push(`/b/${encodeURIComponent(slug)}`);
  }

  return (
    <section
      id="join-booth"
      aria-label="Start shooting or join a friend"
      className="relative scroll-mt-20 overflow-hidden bg-cream pt-16 pb-20 md:pt-24 md:pb-24"
    >
      {/* Subtle warm taupe editorial ribbon across top inspired by Reference #1 ("Kind Words" band) */}
      <div className="border-y border-espresso/15 bg-taupe px-5 py-4 text-center text-cream/90">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="font-script text-2xl text-cream">free &amp; open source</span>
          <span aria-hidden className="hidden h-px w-10 bg-cream/35 sm:inline-block" />
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/85">
            No accounts · No watermarks · Auto-deletes raw captures in 48 hours
          </p>
        </div>
      </div>

      {/* Reference #1 Scrapbook Finale: Flanking taped Polaroid clusters + centered script CTA + Reference #3 underline join form */}
      <div className="mx-auto mt-14 max-w-7xl px-5 md:mt-20 md:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[0.82fr_1.2fr_0.82fr] lg:gap-8">
          {/* Left taped Polaroid cluster (desktop) */}
          <div className="relative hidden min-h-[300px] items-center justify-center lg:flex">
            <div className="polaroid absolute left-2 top-3 w-36 -rotate-[6deg] p-2 pb-5">
              <span className="washi-tape w-12 -rotate-3" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="retro_35mm" scale={0.17} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/65">
                Retro 35mm
              </p>
            </div>
            <div className="polaroid absolute bottom-0 right-2 z-10 w-32 rotate-[5deg] p-2 pb-5">
              <span className="washi-tape w-10 rotate-2" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="pop_art" scale={0.16} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/65">
                Pop Art
              </p>
            </div>
          </div>

          {/* Center editorial invitation & minimalist underline invite-code joiner */}
          <div className="mx-auto max-w-xl text-center">
            <p className="font-script text-4xl leading-tight text-espresso sm:text-5xl">
              Let&apos;s frame your story together
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink/65">
              Pick a frame, shoot your four left-column poses in under a minute, and send your friend a private link to finish the strip.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/booth" className="editorial-btn min-h-[50px] w-full bg-espresso px-9 hover:bg-ink sm:w-auto">
                Start Booth
                <span aria-hidden>→</span>
              </Link>
              <Link href="/booth?frame=custom_upload" className="editorial-outline-btn min-h-[50px] w-full px-7 sm:w-auto">
                Upload Custom Frame
              </Link>
            </div>

            {/* Minimalist underline-only join form inspired by Reference #3 ("Let's work together") */}
            <div className="mt-12 border-t border-hairline pt-9">
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-taupe">
                Joining a friend&apos;s session?
              </p>
              <form onSubmit={handleJoin} className="mx-auto mt-4 flex max-w-md flex-col items-stretch gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 text-left">
                  <label htmlFor="invite-join-input" className="sr-only">
                    Invite link or code
                  </label>
                  <input
                    id="invite-join-input"
                    type="text"
                    value={inviteInput}
                    onChange={(e) => {
                      setInviteInput(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Paste /b/invite-code or full link…"
                    className="w-full border-b border-ink/30 bg-transparent px-1 py-2.5 text-sm text-ink placeholder:text-ink/40 outline-none transition focus:border-ink"
                  />
                </div>
                <button
                  type="submit"
                  className="editorial-btn min-h-[42px] shrink-0 px-6 py-2.5"
                >
                  Join →
                </button>
              </form>
              {error && <p className="mt-2.5 text-xs text-pop">{error}</p>}
            </div>
          </div>

          {/* Right taped Polaroid cluster (desktop) */}
          <div className="relative hidden min-h-[300px] items-center justify-center lg:flex">
            <div className="polaroid absolute right-2 top-3 w-36 rotate-[6deg] p-2 pb-5">
              <span className="washi-tape w-12 rotate-3" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="torn_paper_bw" scale={0.17} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/65">
                Torn Paper
              </p>
            </div>
            <div className="polaroid absolute bottom-0 left-2 z-10 w-32 -rotate-[5deg] p-2 pb-5">
              <span className="washi-tape w-10 -rotate-2" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="valentines" scale={0.16} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-ink/65">
                Valentines
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
