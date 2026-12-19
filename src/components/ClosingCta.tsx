'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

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
      setError('Please paste the invite link or code your friend sent you.');
      return;
    }
    setError('');
    router.push(`/b/${encodeURIComponent(slug)}`);
  }

  return (
    <section
      id="join-booth"
      aria-label="Start shooting or join a friend"
      className="relative scroll-mt-20 overflow-hidden bg-ink py-24 text-white md:py-32"
    >
      {/* Full-bleed vintage camera editorial backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/fiji-cta-bg.jpg"
        alt="Vintage analog cameras arranged in warm studio light"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/55 to-black/70"
      />

      <div className="relative z-10 mx-auto max-w-3xl px-5 text-center md:px-10">
        <p className="font-sans text-[10px] font-medium uppercase tracking-[0.34em] text-white/80">
          Ready to Create Memories?
        </p>
        <h2 className="mt-3 font-sans text-2xl font-normal uppercase tracking-[0.26em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)] sm:text-3xl">
          Start Your Photo Strip
        </h2>
        <p className="mx-auto mt-4 max-w-md text-xs leading-[1.9] text-white/90 sm:text-sm">
          Free forever, with no account needed. Snap your poses in under a minute and send your friend a private link to join.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link
            href="/booth"
            className="fiji-white-btn min-w-[205px] bg-white text-ink hover:border-fiji hover:bg-fiji hover:text-white"
          >
            Start Booth
          </Link>
          <Link href="/booth?frame=custom_upload" className="fiji-white-btn min-w-[205px]">
            Upload Your Frame
          </Link>
        </div>

        {/* Frosted glass friend-invite join bar */}
        <div className="mx-auto mt-12 max-w-lg border border-white/25 bg-black/35 p-6 backdrop-blur-md sm:p-7">
          <p className="font-sans text-[10px] font-medium uppercase tracking-[0.28em] text-white/85">
            Got a Friend&apos;s Invite Link?
          </p>
          <form onSubmit={handleJoin} className="mt-4 flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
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
                placeholder="Paste your friend's link or code here…"
                className="w-full border-b border-white/40 bg-transparent px-1 py-2.5 text-sm text-white placeholder:text-white/55 outline-none transition focus:border-white"
              />
            </div>
            <button
              type="submit"
              className="border border-white bg-white px-7 py-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-ink transition hover:border-fiji hover:bg-fiji hover:text-white"
            >
              Join →
            </button>
          </form>
          {error && <p className="mt-2.5 text-xs text-white/90">{error}</p>}
        </div>
      </div>
    </section>
  );
}
