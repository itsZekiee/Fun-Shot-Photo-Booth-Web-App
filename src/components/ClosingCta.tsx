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
      setError('Paste a valid /b/ invite link or session code from your friend.');
      return;
    }
    setError('');
    router.push(`/b/${encodeURIComponent(slug)}`);
  }

  return (
    <section aria-label="Start shooting or join a friend" className="mx-auto max-w-7xl px-5 pt-20 pb-2 md:px-10 md:pt-24">
      <div className="relative overflow-hidden rounded-[32px] border border-ink bg-ink px-6 py-12 text-cream shadow-soft sm:px-10 sm:py-16 md:px-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-pop/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-rose/15 blur-3xl"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-cream/60">
              free · instant · browser-based
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.05] text-white sm:text-5xl">
              Ready for your <em className="font-normal text-rose">close-up?</em>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-cream/75 sm:text-base">
              Pick a frame, shoot your left column in under a minute, and send your friend the invite link to finish the strip together.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/booth" className="pop-btn min-h-[50px] w-full px-9 py-4 sm:w-auto">
                Start Booth
                <span aria-hidden>→</span>
              </Link>
              <Link
                href="/booth?frame=custom_upload"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-cream/30 bg-white/5 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-cream transition duration-200 hover:border-white hover:bg-white/15 sm:w-auto"
              >
                Upload Custom Frame
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-sm sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/65">
              Joining a friend?
            </p>
            <h3 className="mt-1.5 text-base font-semibold text-white">
              Jump straight into an invite link
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-cream/65">
              Paste the <span className="font-mono text-cream/90">/b/…</span> link or invite code your friend sent you.
            </p>

            <form onSubmit={handleJoin} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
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
                className="min-h-[46px] flex-1 rounded-full border border-white/20 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-cream/40 outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20"
              />
              <button
                type="submit"
                className="min-h-[46px] shrink-0 rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition hover:bg-rose active:scale-95"
              >
                Join →
              </button>
            </form>
            {error && <p className="mt-2 text-xs text-rose">{error}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
