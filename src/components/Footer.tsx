import Link from 'next/link';
import { GITHUB_URL } from './Nav';

export function Footer() {
  return (
    <footer className="border-t border-espresso bg-espresso text-cream/85">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-20">
        {/* 3-column centered editorial layout with vertical hairline dividers inspired by Reference #1 */}
        <div className="grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-cream/15">
          {/* Column 1: Explore */}
          <div className="text-center md:px-8">
            <p className="font-script text-2xl text-cream">where to next?</p>
            <ul className="mt-5 space-y-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-cream/75">
              <li>
                <Link href="/booth" className="transition hover:text-white">
                  Start Booth
                </Link>
              </li>
              <li>
                <Link href="/#frame-studio" className="transition hover:text-white">
                  Frame Studio
                </Link>
              </li>
              <li>
                <Link href="/#how" className="transition hover:text-white">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#features" className="transition hover:text-white">
                  Studio Toolkit
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="transition hover:text-white">
                  Community Gallery
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-white">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Brand Centerpiece */}
          <div className="flex flex-col items-center justify-center text-center md:px-8">
            <Link
              href="/"
              className="inline-flex items-center bg-cream px-4 py-2 shadow-card transition hover:opacity-95"
              aria-label="Fun Shot home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Fun Shot — Frame Your Moments"
                width={600}
                height={143}
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-5 max-w-xs text-xs leading-relaxed text-cream/70">
              A free, open-source dual-column photobooth for friends and long-distance duos. No accounts, no subscriptions, no fees.
            </p>
            <div className="mt-5 flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/75">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="border-b border-cream/35 pb-0.5 transition hover:border-white hover:text-white"
              >
                GitHub
              </a>
              <span aria-hidden className="text-cream/25">•</span>
              <Link href="/privacy" className="border-b border-cream/35 pb-0.5 transition hover:border-white hover:text-white">
                Privacy
              </Link>
              <span aria-hidden className="text-cream/25">•</span>
              <Link href="/terms" className="border-b border-cream/35 pb-0.5 transition hover:border-white hover:text-white">
                Terms
              </Link>
            </div>
          </div>

          {/* Column 3: Privacy & Open Source */}
          <div className="text-center md:px-8">
            <p className="font-script text-2xl text-cream">privacy &amp; craft</p>
            <ul className="mt-5 space-y-2.5 text-xs leading-relaxed text-cream/70">
              <li>MIT licensed · contributions welcome.</li>
              <li>Raw captures auto-delete after 48 hours.</li>
              <li>Gallery entries are explicit opt-in only.</li>
              <li className="pt-1">
                <a
                  href="https://code-with-zeke-rho.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[10px] uppercase tracking-[0.2em] text-cream/90 underline decoration-cream/35 underline-offset-4 transition hover:text-white hover:decoration-white"
                >
                  created by codewithzeke
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-cream/10 pt-6 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-cream/45">
          funshot · free &amp; open source dual-column photobooth
        </div>
      </div>
    </footer>
  );
}
