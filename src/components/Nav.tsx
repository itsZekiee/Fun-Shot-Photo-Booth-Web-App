'use client';
import Link from 'next/link';
import { useState } from 'react';

export const GITHUB_URL =
  process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com/itsZekiee/Fun-Shot-Photo-Booth-Web-App';

const links = [
  { href: '/booth', label: 'Start Booth' },
  { href: '/#frame-studio', label: 'Frame Studio' },
  { href: '/gallery', label: 'Community Gallery' },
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
        <ul className="hidden items-center gap-8 text-[11px] font-medium uppercase tracking-[0.2em] text-ink/80 md:flex">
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
              className="rounded-full border border-ink/25 bg-white px-4 py-2 text-ink transition hover:border-ink hover:bg-ink hover:text-white"
            >
              Open Source
            </a>
          </li>
        </ul>
        <button className="md:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span className="block h-0.5 w-6 bg-ink" />
          <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
          <span className="mt-1.5 block h-0.5 w-4 bg-ink" />
        </button>
      </nav>
      {open && (
        <ul className="flex flex-col gap-4 border-t border-hairline bg-cream px-5 py-5 text-xs font-medium uppercase tracking-[0.2em] md:hidden">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              Open Source
            </a>
          </li>
        </ul>
      )}
    </header>
  );
}
