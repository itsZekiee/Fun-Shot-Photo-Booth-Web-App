import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — Fun Shot',
  description:
    'How Fun Shot handles captured photobooth photos, custom frame uploads, email invites, opt-in community gallery consent, and 48-hour automatic deletion.',
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 md:px-10">
      <p className="eyebrow">privacy policy · funshot</p>
      <h1 className="mt-3 font-display text-4xl font-semibold md:text-5xl">Your photos belong to you.</h1>
      <p className="mt-4 text-sm leading-relaxed text-ink/70">
        Fun Shot (<strong>funshot</strong>) is a free, open-source dual-column photobooth created by{' '}
        <strong>codewithzeke</strong>. We collect only the minimum data needed to run your two-person booth session and
        automatically delete raw captures after 48 hours.
      </p>

      <div className="mt-10 space-y-8 border-t border-hairline pt-8 text-sm leading-relaxed text-ink/75">
        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">1. What We Collect</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong>Captured Photos (L1–L4 &amp; R1–R4):</strong> Stored privately in object storage and served only
              through short-lived pre-signed URLs to holders of your session.
            </li>
            <li>
              <strong>Custom Uploaded Frames:</strong> Optional PNG/WebP overlays uploaded by Person 1 are stored privately
              for the duration of the session so Person 2 sees the exact same frame.
            </li>
            <li>
              <strong>Email Addresses (Optional):</strong> If you choose to send an invite email or receive a thank-you link,
              we store Person 2&apos;s and/or Person 1&apos;s email solely to deliver those transactional{' '}
              <strong>funshot</strong> messages. We never sell, rent, or use emails for marketing.
            </li>
            <li>
              <strong>Feedback &amp; Opt-In Community Gallery:</strong> Feedback ratings, tags, comments, and optional
              display names are saved when submitted. Your completed strip is published to the public Community Gallery{' '}
              <strong>only if you explicitly check the opt-in consent box</strong> (unchecked by default).
            </li>
            <li>
              <strong>Non-PII Product Analytics:</strong> We record anonymous, non-personal lifecycle event counts (such as
              session started or strip exported) without storing personal identities or third-party ad trackers.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">2. 48-Hour Auto-Deletion &amp; Permanent Delete</h2>
          <p className="mt-3">
            An automated hourly cleanup job permanently deletes raw <code>L1–L4</code> and <code>R1–R4</code> captures,
            custom frame overlays, personal text, and email addresses <strong>48 hours</strong> after a booth session is
            created.
          </p>
          <p className="mt-3">
            Need everything removed immediately? Click <strong>&ldquo;Delete Strip Permanently&rdquo;</strong> in your
            booth or Export Studio at any time to immediately cascade-delete your session, raw captures, custom frame,
            feedback, and any public Community Gallery entry from both PostgreSQL and object storage.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">3. Local-First Processing</h2>
          <p className="mt-3">
            All 4-layer strip compositing, custom text rendering, Web Audio trimming, and PNG / JPG / MP4 encoding via{' '}
            <code>ffmpeg.wasm</code> run directly in your browser. Local audio files you upload never leave your device.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">4. Questions or Removal Requests</h2>
          <p className="mt-3">
            Because Fun Shot is open source, you can inspect the full data lifecycle directly in the repository or open an
            issue for any privacy or removal request.
          </p>
        </section>
      </div>

      <div className="mt-12 flex flex-wrap gap-3 border-t border-hairline pt-8">
        <Link href="/booth" className="pill-btn">
          Start Booth →
        </Link>
        <Link href="/terms" className="ghost-btn">
          Read Terms
        </Link>
      </div>
    </article>
  );
}
