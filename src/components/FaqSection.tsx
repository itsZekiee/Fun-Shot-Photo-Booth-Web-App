'use client';

import Link from 'next/link';
import { useState } from 'react';

const FAQS = [
  {
    q: 'Do I need an account or have to pay?',
    a: 'No. Fun Shot is 100% free and open source—there are no sign-ups, subscriptions, watermarks, or checkout forms. Open the booth and start shooting immediately.',
  },
  {
    q: 'Does my friend need to be online at the same time?',
    a: 'Not at all. Person 1 shoots the left column (L1–L4) and locks in their poses to unlock a private /b/ invite link and optional invite email. Person 2 can open that link anytime within 48 hours from any phone or laptop to match the right column.',
  },
  {
    q: 'Are my photos private? How long are they stored?',
    a: 'Yes. Every session is private by default behind its unique invite link, and raw captures plus custom uploaded frames auto-delete after 48 hours. Strips only appear in the Community Gallery if you explicitly opt in after finishing.',
  },
  {
    q: 'How does the ghost pose-matching guide work?',
    a: 'When Person 2 shoots each right-column frame, the viewfinder layers a horizontally mirrored ghost preview of Person 1’s matching shot over the live camera. Use the opacity slider (0–60%) and blend toggle to line up half-hearts, hand-offs, and eye-lines cleanly.',
  },
  {
    q: 'What formats can I download, and does MP4 include audio?',
    a: 'You can export lossless PNG, share-friendly JPG, and H.264 MP4 video reels—complete with your selected song snippet—entirely inside your browser.',
  },
  {
    q: 'Can I upload my own custom PNG frame?',
    a: 'Yes! Pick "Upload Custom Frame" to drop in a transparent PNG or WebP (up to 8 MB). You can toggle cutout or border compositing modes, pick a background fill color, and customize captions across 7 bundled fonts.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 border-b border-hairline bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[0.82fr_1.18fr] md:gap-16 md:px-10">
        <div className="md:sticky md:top-28 md:self-start">
          <p className="eyebrow">common questions · faq</p>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.06] sm:text-4xl md:text-5xl">
            Good to know before you <em className="font-normal text-espresso">shoot</em>
          </h2>
          <p className="mt-2 font-script text-xl text-taupe">
            privacy, duo links &amp; exports
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink/65">
            Quick answers on camera privacy, async duo invites, custom PNG overlays, and browser-based exports.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/booth" className="editorial-btn px-7 py-3.5">
              Start Booth →
            </Link>
            <Link href="/privacy" className="editorial-outline-btn px-6 py-3.5">
              Privacy Policy
            </Link>
          </div>
        </div>

        <dl className="divide-y divide-hairline border-y border-hairline">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-5">
                <dt>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="group flex w-full items-center justify-between gap-6 text-left"
                  >
                    <span className="text-base font-semibold text-ink transition group-hover:text-taupe sm:text-lg">
                      {item.q}
                    </span>
                    <span
                      aria-hidden
                      className={`grid h-8 w-8 shrink-0 place-items-center border border-hairline bg-cream text-base text-ink transition duration-200 group-hover:border-ink ${
                        isOpen ? 'rotate-45 border-ink bg-ink text-cream' : ''
                      }`}
                    >
                      +
                    </span>
                  </button>
                </dt>
                {isOpen && (
                  <dd className="mt-3.5 max-w-2xl pr-10 text-sm leading-relaxed text-ink/70">
                    {item.a}
                  </dd>
                )}
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
