import Link from 'next/link';
import { GITHUB_URL } from './Nav';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0B0A10] text-white/80">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-20">
        <div className="grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/10">
          {/* Column 1: Explore */}
          <div className="text-center md:px-8">
            <p className="font-script text-2xl text-[#FFD166]">where to next?</p>
            <ul className="mt-5 space-y-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-white/75">
              <li>
                <Link href="/booth" className="transition hover:text-pop">
                  Start Booth
                </Link>
              </li>
              <li>
                <Link href="/#frame-studio" className="transition hover:text-pop">
                  Frame Studio
                </Link>
              </li>
              <li>
                <Link href="/#how" className="transition hover:text-pop">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#features" className="transition hover:text-pop">
                  Studio Toolkit
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="transition hover:text-pop">
                  Community Gallery
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-pop">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Brand Centerpiece */}
          <div className="flex flex-col items-center justify-center text-center md:px-8">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-cream px-4 py-2 shadow-card transition hover:scale-[1.02]"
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
            <p className="mt-5 max-w-xs text-xs leading-relaxed text-white/65">
              A free, open-source dual-column photobooth for friends and long-distance duos. No accounts, no subscriptions, no fees.
            </p>
            <div className="mt-5 flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white/75">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="border-b border-white/25 pb-0.5 transition hover:border-pop hover:text-pop"
              >
                GitHub
              </a>
              <span aria-hidden className="text-white/25">•</span>
              <Link href="/privacy" className="border-b border-white/25 pb-0.5 transition hover:border-pop hover:text-pop">
                Privacy
              </Link>
              <span aria-hidden className="text-white/25">•</span>
              <Link href="/terms" className="border-b border-white/25 pb-0.5 transition hover:border-pop hover:text-pop">
                Terms
              </Link>
            </div>
          </div>

          {/* Column 3: Privacy & Open Source */}
          <div className="text-center md:px-8">
            <p className="font-script text-2xl text-[#FF6B93]">privacy &amp; craft</p>
            <ul className="mt-5 space-y-2.5 text-xs leading-relaxed text-white/65">
              <li>MIT licensed · contributions welcome.</li>
              <li>Raw captures auto-delete after 48 hours.</li>
              <li>Gallery entries are explicit opt-in only.</li>
              <li className="pt-1">
                <a
                  href="https://code-with-zeke-rho.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFD166] underline decoration-[#FFD166]/40 underline-offset-4 transition hover:text-white hover:decoration-white"
                >
                  created by codewithzeke
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-white/40">
          funshot · free &amp; open source dual-column photobooth
        </div>
      </div>
    </footer>
  );
}
