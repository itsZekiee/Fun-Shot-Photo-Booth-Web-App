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
      className="studio-grain relative scroll-mt-20 overflow-hidden bg-gradient-to-br from-[#1C1026] via-[#13111C] to-[#231227] py-20 text-white md:py-28"
    >
      {/* Warm velvet studio glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-pop/25 blur-[130px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-8 h-96 w-96 rounded-full bg-marigold/20 blur-[130px]"
      />

      <div className="relative mx-auto max-w-7xl px-5 md:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.24fr_0.8fr] lg:gap-8">
          {/* Left taped Polaroid cluster (desktop) */}
          <div className="relative hidden min-h-[310px] items-center justify-center lg:flex">
            <div className="polaroid absolute left-1 top-3 w-36 -rotate-[7deg] p-2 pb-5">
              <span className="washi-tape tape-gold w-12 -rotate-3" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="retro_35mm" scale={0.17} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/75">
                Retro 35mm
              </p>
            </div>
            <div className="polaroid absolute bottom-0 right-1 z-10 w-32 rotate-[6deg] p-2 pb-5">
              <span className="washi-tape tape-coral w-10 rotate-2" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="pop_art" scale={0.16} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/75">
                Pop Art
              </p>
            </div>
          </div>

          {/* Center invitation & sleek joiner */}
          <div className="mx-auto max-w-xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD166]">
              Free · Instant · Zero Watermarks
            </span>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.05] text-white sm:text-5xl">
              Let&apos;s frame your story{' '}
              <span className="bg-gradient-to-r from-[#FF4D7D] via-[#FF8A5B] to-[#FFD166] bg-clip-text italic font-normal text-transparent">
                together
              </span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/75">
              Pick a frame, shoot your four left-column poses in under a minute, and send your friend a private invite link to finish the strip.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/booth" className="editorial-btn min-h-[52px] w-full px-9 sm:w-auto">
                Start Booth
                <span aria-hidden>→</span>
              </Link>
              <Link
                href="/booth?frame=custom_upload"
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-ink sm:w-auto"
              >
                Upload Custom Frame
              </Link>
            </div>

            {/* Sleek dark-glass underline join bar */}
            <div className="mt-11 rounded-3xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-md sm:p-6">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD166]">
                Joining a friend&apos;s session?
              </p>
              <form
                onSubmit={handleJoin}
                className="mx-auto mt-3.5 flex flex-col items-stretch gap-3 sm:flex-row sm:items-end"
              >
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
                    className="w-full border-b border-white/30 bg-transparent px-1 py-2.5 text-sm text-white placeholder:text-white/45 outline-none transition focus:border-[#FFD166]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] shrink-0 rounded-full bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-ink transition hover:bg-[#FFD166] active:scale-95"
                >
                  Join →
                </button>
              </form>
              {error && <p className="mt-2.5 text-xs text-[#FF8FA3]">{error}</p>}
            </div>
          </div>

          {/* Right taped Polaroid cluster (desktop) */}
          <div className="relative hidden min-h-[310px] items-center justify-center lg:flex">
            <div className="polaroid absolute right-1 top-3 w-36 rotate-[7deg] p-2 pb-5">
              <span className="washi-tape tape-cobalt w-12 rotate-3" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="torn_paper_bw" scale={0.17} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/75">
                Torn Paper
              </p>
            </div>
            <div className="polaroid absolute bottom-0 left-1 z-10 w-32 -rotate-[6deg] p-2 pb-5">
              <span className="washi-tape tape-teal w-10 -rotate-2" aria-hidden />
              <div className="overflow-hidden bg-cream">
                <SampleStrip themeId="valentines" scale={0.16} />
              </div>
              <p className="mt-1.5 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink/75">
                Valentines
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
