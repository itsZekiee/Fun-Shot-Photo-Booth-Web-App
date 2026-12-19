'use client';
import Link from 'next/link';
import { useState } from 'react';

export const GITHUB_URL =
  process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com/itsZekiee/Fun-Shot-Photo-Booth-Web-App';

const links = [
  { href: '/#frame-studio', label: 'Frame Studio' },
  { href: '/#how', label: 'How It Works' },
  { href: '/#features', label: 'Features' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/#faq', label: 'FAQ' },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-cream/90 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10" aria-label="Main">
        <Link
          href="/"
          className="inline-flex items-center"
          aria-label="Fun Shot home"
          onClick={() => setOpen(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Fun Shot — Frame Your Moments"
            width={600}
            height={143}
            className="h-9 w-auto md:h-10"
          />
        </Link>
        <ul className="hidden items-center gap-6 text-[11px] font-medium uppercase tracking-[0.18em] text-ink/80 xl:gap-7 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="transition hover:text-ink">
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-ink"
            >
              Open Source
            </a>
          </li>
          <li>
            <Link
              href="/booth"
              className="rounded-full bg-ink px-4 py-2 text-white shadow-card transition hover:bg-black"
            >
              Start Booth →
            </Link>
          </li>
        </ul>
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full border border-hairline bg-white text-ink transition active:scale-95 lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? (
            <span className="text-xl leading-none" aria-hidden>×</span>
          ) : (
            <span className="flex flex-col items-end gap-1.5" aria-hidden>
              <span className="block h-0.5 w-5 rounded-full bg-ink" />
              <span className="block h-0.5 w-5 rounded-full bg-ink" />
              <span className="block h-0.5 w-3.5 rounded-full bg-ink" />
            </span>
          )}
        </button>
      </nav>
      {open && (
        <>
          <div
            className="fixed inset-0 top-[73px] z-30 bg-ink/25 backdrop-blur-[2px] lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <ul className="relative z-40 flex flex-col border-t border-hairline bg-cream px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] shadow-soft lg:hidden">
            {links.map((l) => (
              <li key={l.href} className="border-b border-hairline/70 last:border-b-0">
                <Link
                  href={l.href}
                  className="flex min-h-[48px] items-center justify-between text-ink transition active:text-pop"
                  onClick={() => setOpen(false)}
                >
                  <span>{l.label}</span>
                  <span aria-hidden className="text-ink/40">→</span>
                </Link>
              </li>
            ))}
            <li className="pt-2 pb-1">
              <Link
                href="/booth"
                onClick={() => setOpen(false)}
                className="flex min-h-[48px] items-center justify-center rounded-full bg-ink text-white transition active:bg-black"
              >
                Start Booth →
              </Link>
            </li>
            <li className="pb-1">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[48px] items-center justify-center rounded-full border border-ink/25 bg-white text-ink transition active:bg-ink active:text-white"
              >
                Open Source
              </a>
            </li>
          </ul>
        </>
      )}
    </header>
  );
}
