import Link from 'next/link';
import { GITHUB_URL } from './Nav';

export function Footer() {
  return (
    <footer className="border-t border-hairline bg-white text-ink">
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-10">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="inline-flex items-center" aria-label="Fun Shot home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Fun Shot — Frame Your Moments"
              width={600}
              height={143}
              className="h-9 w-auto"
            />
          </Link>

          <p className="mt-4 max-w-md text-xs leading-[1.9] text-taupe">
            A free, open-source dual-column photobooth for friends and long-distance duos. Raw captures auto-delete after 48 hours; gallery entries are opt-in only.
          </p>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 font-sans text-[10px] font-medium uppercase tracking-[0.26em] text-ink/75">
            <li>
              <Link href="/booth" className="transition hover:text-fiji">
                Start Booth
              </Link>
            </li>
            <li>
              <Link href="/#overview" className="transition hover:text-fiji">
                Overview
              </Link>
            </li>
            <li>
              <Link href="/#frame-studio" className="transition hover:text-fiji">
                Frame Studio
              </Link>
            </li>
            <li>
              <Link href="/gallery" className="transition hover:text-fiji">
                Gallery
              </Link>
            </li>
            <li>
              <Link href="/#faq" className="transition hover:text-fiji">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/business/signup" className="transition hover:text-fiji">
                Business Kiosk
              </Link>
            </li>
            <li>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="transition hover:text-fiji">
                GitHub
              </a>
            </li>
          </ul>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-hairline pt-6 text-[10px] uppercase tracking-[0.22em] text-taupe sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <span>funshot · MIT open source</span>
            <Link href="/privacy" className="transition hover:text-fiji">
              Privacy
            </Link>
            <Link href="/terms" className="transition hover:text-fiji">
              Terms
            </Link>
          </div>
          <a
            href="https://code-with-zeke-rho.vercel.app/"
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-fiji"
          >
            created by codewithzeke
          </a>
        </div>
      </div>
    </footer>
  );
}
