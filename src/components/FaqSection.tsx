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
    <section id="faq" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-4xl px-5 md:px-10">
        <div className="text-center">
          <p className="eyebrow">Common Questions</p>
          <h2 className="mt-2.5 font-sans text-lg font-normal uppercase tracking-[0.28em] text-ink sm:text-xl">
            Frequently Asked
          </h2>
        </div>

        <dl className="mt-12 divide-y divide-hairline border-y border-hairline">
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
                    <span className="text-sm font-medium tracking-[0.02em] text-ink transition group-hover:text-fiji sm:text-[15px]">
                      {item.q}
                    </span>
                    <span
                      aria-hidden
                      className={`text-lg font-light text-taupe transition duration-200 group-hover:text-fiji ${
                        isOpen ? 'rotate-45 text-fiji' : ''
                      }`}
                    >
                      +
                    </span>
                  </button>
                </dt>
                {isOpen && (
                  <dd className="mt-3.5 max-w-2xl pr-8 text-xs leading-[1.9] text-taupe sm:text-[13px]">
                    {item.a}
                  </dd>
                )}
              </div>
            );
          })}
        </dl>

        <div className="mt-10 text-center">
          <Link
            href="/privacy"
            className="font-sans text-[10px] uppercase tracking-[0.26em] text-taupe underline decoration-hairline underline-offset-4 transition hover:text-fiji hover:decoration-fiji"
          >
            Read our Privacy Policy →
          </Link>
        </div>
      </div>
    </section>
  );
}
