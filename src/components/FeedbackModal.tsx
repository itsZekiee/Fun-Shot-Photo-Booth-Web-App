'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api, putToStorage, type Presigned } from '@/lib/client/api';
import { FEEDBACK_TAGS } from '@/lib/ids';

interface Props {
  open: boolean;
  slug: string;
  hasHostEmail?: boolean;
  onClose: () => void;
  onSubmitted: () => void;
  onDelete: () => Promise<void>;
  /** flattened 1200×3200 JPG of the current strip (only built when consent is given) */
  buildComposite: () => Promise<Blob>;
}

const EMOJI = ['😖', '🙁', '😐', '😊', '🤩'];

export function FeedbackModal({ open, slug, hasHostEmail, onClose, onSubmitted, onDelete, buildComposite }: Props) {
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [p1Email, setP1Email] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [consent, setConsent] = useState(false); // unchecked by default — explicit opt-in only
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<null | { published: boolean; thankYouSent?: boolean }>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, onClose]);

  if (!open) return null;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      let compositeKey: string | undefined;
      if (consent) {
        const blob = await buildComposite();
        const p = await api<Presigned>(`/api/b/${slug}/composite/presign`, { method: 'POST', json: { contentType: 'image/jpeg' } });
        await putToStorage(p, blob);
        compositeKey = p.key;
      }
      const r = await api<{ published: boolean; thankYouSent?: boolean }>(`/api/b/${slug}/feedback`, {
        method: 'POST',
        json: {
          rating,
          tags,
          comment,
          displayName: name,
          p1Email: p1Email.trim() || undefined,
          consentPublicGallery: consent,
          compositeKey,
          website: honeypot,
        },
      });
      setDone(r);
      onSubmitted();
    } catch (e: any) {
      setError(e.message ?? 'Could not send feedback');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-ink/45 p-0 backdrop-blur-sm sm:place-items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fb-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-hairline bg-cream p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-[28px] sm:p-8"
      >
        {done ? (
          <div className="py-6 text-center">
            <p className="text-5xl">💌</p>
            <h2 id="fb-title" className="mt-4 font-display text-3xl font-semibold">
              Thank you for trying funshot!
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/70">
              {done.published
                ? 'Your strip is now featured in the Community Gallery on the home page.'
                : 'Your feedback is saved and your strip stays private.'}
            </p>
            {done.thankYouSent && (
              <p className="mt-2 font-mono text-[11px] text-ink/60">
                A thank-you email with your strip link has been sent from funshot.
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {done.published && (
                <Link href="/gallery" className="pill-btn">
                  See the gallery
                </Link>
              )}
              <button type="button" className="ghost-btn" onClick={onClose}>
                Back to studio
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">your strip is saved</p>
                <h2 id="fb-title" className="mt-2 font-display text-3xl font-semibold">
                  How was funshot?
                </h2>
              </div>
              <button
                ref={first}
                type="button"
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-white text-lg"
                onClick={onClose}
              >
                ×
              </button>
            </div>

            <div className="mt-6 flex justify-between gap-1.5" role="radiogroup" aria-label="Rating">
              {EMOJI.map((e, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={rating === i + 1}
                  aria-label={`${i + 1} of 5`}
                  onClick={() => setRating(i + 1)}
                  className={`flex-1 rounded-2xl border py-3 text-3xl transition ${
                    rating === i + 1
                      ? 'scale-105 border-ink bg-white ring-2 ring-ink/20'
                      : 'border-hairline bg-white/70 grayscale hover:grayscale-0'
                  }`}
                >
                  {e}
                  <span className="mt-0.5 block font-mono text-[10px]">{'★'.repeat(i + 1)}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {FEEDBACK_TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="chip"
                  data-on={tags.includes(t)}
                  onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}
                >
                  {t}
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Anything we should improve? Your honest feedback is appreciated (optional)"
              className="field mt-5 resize-none"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder="Display nickname / handle (optional)"
                className="field"
              />
              {!hasHostEmail && (
                <input
                  type="email"
                  value={p1Email}
                  onChange={(e) => setP1Email(e.target.value)}
                  placeholder="Host email for thank-you link (optional)"
                  className="field"
                />
              )}
            </div>
            {hasHostEmail && (
              <p className="mt-2 font-mono text-[10px] text-ink/55">
                A thank-you email with your strip link will also be sent to the host&apos;s email on file.
              </p>
            )}

            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="sr-only"
            />

            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-hairline bg-white p-4 text-sm leading-snug">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-pop"
              />
              <span>
                Yes, I agree to display our completed photo strip in the public Fun Shot Community Gallery on the home page (replaces an older featured slot).
                <span className="mt-1 block text-xs text-ink/55">
                  Unchecked = we save only your feedback and never publish the strip.
                </span>
              </span>
            </label>

            {error && (
              <p role="alert" className="mt-4 text-sm text-pop">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button type="button" className="pill-btn min-h-[48px] w-full sm:w-auto" disabled={!rating || busy} onClick={submit}>
                {busy ? 'Sending…' : consent ? 'Send & publish' : 'Send feedback'}
              </button>
              <button type="button" className="ghost-btn min-h-[44px] w-full sm:w-auto" onClick={onClose}>
                Maybe later
              </button>
              <button
                type="button"
                className="text-center text-xs font-medium text-ink/55 underline hover:text-pop sm:ml-auto sm:text-left"
                onClick={async () => {
                  if (confirm('Delete this strip permanently? This removes the captures, feedback and any gallery entry.'))
                    await onDelete();
                }}
              >
                Delete Strip Permanently
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
