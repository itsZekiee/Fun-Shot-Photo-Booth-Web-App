'use client';

import Link from 'next/link';
import { Suspense, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, ApiClientError } from '@/lib/client/api';

function BusinessLoginInner() {
  const params = useSearchParams();
  const urlError = params.get('error');

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(urlError);
  const [sent, setSent] = useState<{ message: string; devVerifyUrl?: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ ok: boolean; message: string; devVerifyUrl?: string }>('/api/business/login', {
        method: 'POST',
        json: { email },
      });
      setSent({ message: res.message, devVerifyUrl: res.devVerifyUrl });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not request sign-in link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-lg px-5 py-20 md:py-28">
      <div className="text-center">
        <p className="eyebrow text-fiji">Fun Shot Business</p>
        <h1 className="mt-2.5 font-sans text-xl font-normal uppercase tracking-[0.24em] text-ink sm:text-2xl">
          Sign In With Magic Link
        </h1>
        <p className="mt-3 text-xs leading-[1.9] text-taupe sm:text-[13px]">
          Enter your business email and we&apos;ll send a passwordless one-time link to open your dashboard.
        </p>
      </div>

      <div className="mt-10 border border-hairline bg-white p-6 shadow-card sm:p-9">
        {sent ? (
          <div className="space-y-5 text-center">
            <p className="text-sm leading-relaxed text-ink">{sent.message}</p>
            {sent.devVerifyUrl && (
              <div className="border border-fiji/30 bg-mist p-4 text-left">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-fiji">
                  Local Dev Mode
                </p>
                <a href={sent.devVerifyUrl} className="fiji-btn mt-3 w-full text-center">
                  Open Dashboard Now →
                </a>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSent(null)}
              className="text-xs uppercase tracking-[0.2em] text-taupe underline underline-offset-4 hover:text-fiji"
            >
              Use another email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
                Owner Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourcafe.com"
                className="field mt-2"
              />
            </div>

            {error && (
              <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="fiji-btn min-h-[48px] w-full">
              {busy ? 'Sending Link…' : 'Send Sign-In Link →'}
            </button>

            <p className="text-center text-xs text-taupe">
              New venue?{' '}
              <Link href="/business/signup" className="text-fiji underline underline-offset-4 hover:text-ink">
                Create a free kiosk account
              </Link>
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

export default function BusinessLoginPage() {
  return (
    <Suspense fallback={<p className="py-28 text-center font-mono text-xs uppercase tracking-widest text-taupe">Loading…</p>}>
      <BusinessLoginInner />
    </Suspense>
  );
}
