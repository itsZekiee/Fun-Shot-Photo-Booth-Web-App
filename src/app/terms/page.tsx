import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Use — Fun Shot',
  description:
    'Free, open-source terms of use for Fun Shot (created by codewithzeke), acceptable use, and rights for uploaded photos and community gallery strips.',
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 md:px-10">
      <p className="eyebrow">terms of use · funshot</p>
      <h1 className="mt-3 font-display text-4xl font-semibold md:text-5xl">Free, open-source &amp; respectful.</h1>
      <p className="mt-4 text-sm leading-relaxed text-ink/70">
        <strong>Fun Shot (funshot)</strong> is a free, MIT-licensed open-source web application{' '}
        <strong>created by codewithzeke</strong>. By using Fun Shot, you agree to these simple terms.
      </p>

      <div className="mt-10 space-y-8 border-t border-hairline pt-8 text-sm leading-relaxed text-ink/75">
        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">1. Free &amp; Open-Source Service</h2>
          <p className="mt-3">
            Fun Shot is provided completely free of charge with no subscriptions, hidden fees, or commercial checkout
            flows. The software is provided &ldquo;as is&rdquo; under the MIT License without warranties of uninterrupted
            uptime or permanent storage.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">2. Your Content &amp; Consent</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              You retain full ownership of the photos, custom PNG/WebP frames, and captions you create or upload.
            </li>
            <li>
              You represent that you have the right to upload any custom frame image or photo you use, and that you have
              your friend&apos;s permission before sending them an invite email or opting your shared strip into the public
              Community Gallery.
            </li>
            <li>
              If you explicitly check the opt-in consent box after exporting, you grant Fun Shot a revocable license to
              display the flattened composite strip in the public Community Gallery until it rotates out or you click{' '}
              <strong>Delete Strip Permanently</strong>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">3. Acceptable Use</h2>
          <p className="mt-3">
            Do not upload unlawful, abusive, hateful, non-consensual, or infringing content, and do not abuse the invite
            email or session endpoints for spam. We reserve the right to remove any public Community Gallery entry that
            violates these guidelines.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">4. Ephemeral Storage</h2>
          <p className="mt-3">
            Booth sessions and raw captures expire automatically after <strong>48 hours</strong>. Always download your
            PNG, JPG, or MP4 strip before the link expires.
          </p>
        </section>
      </div>

      <div className="mt-12 flex flex-wrap gap-3 border-t border-hairline pt-8">
        <Link href="/booth" className="pill-btn">
          Start Booth →
        </Link>
        <Link href="/privacy" className="ghost-btn">
          Read Privacy Policy
        </Link>
      </div>
    </article>
  );
}
