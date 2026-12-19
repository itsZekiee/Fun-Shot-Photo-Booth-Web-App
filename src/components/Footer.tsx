import Link from 'next/link';
import { GITHUB_URL } from './Nav';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-hairline bg-white">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-10">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <Link href="/" className="inline-flex items-center" aria-label="Fun Shot home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Fun Shot — Frame Your Moments"
                width={600}
                height={143}
                className="h-10 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink/65">
              A free, open-source dual-column photobooth for friends and long-distance duos. No accounts, no subscriptions, no fees.
            </p>
          </div>
          <div>
            <p className="eyebrow">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink/75">
              <li>
                <Link href="/booth" className="transition hover:text-ink">
                  Start Booth
                </Link>
              </li>
              <li>
                <Link href="/#frame-studio" className="transition hover:text-ink">
                  Frame Studio &amp; Custom Upload
                </Link>
              </li>
              <li>
                <Link href="/#how" className="transition hover:text-ink">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#features" className="transition hover:text-ink">
                  Studio Features
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="transition hover:text-ink">
                  Community Gallery
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-ink">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="eyebrow">Open Source &amp; Privacy</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink/65">
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-4 transition hover:text-pop">
                  View source on GitHub
                </a>
              </li>
              <li>MIT licensed. Contributions welcome.</li>
              <li>Raw captures auto-delete after 48 hours. Gallery entries are explicit opt-in only.</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-hairline pt-6 text-xs text-ink/55 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="font-mono tracking-wide">funshot · free &amp; open source</p>
            <Link href="/privacy" className="transition hover:text-ink">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-ink">
              Terms of Use
            </Link>
          </div>
          <a
            href="https://code-with-zeke-rho.vercel.app/"
            target="_blank"
            rel="noreferrer"
            className="font-mono tracking-wide text-ink/75 underline-offset-4 transition hover:text-ink hover:underline"
          >
            created by codewithzeke
          </a>
        </div>
      </div>
    </footer>
  );
}
