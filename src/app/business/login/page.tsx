'use client';

import Link from 'next/link';
import { Suspense, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiClientError } from '@/lib/client/api';

function BusinessLoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const urlError = params.get('error');

  const [mode, setMode] = useState<'magic' | 'password'>('magic');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(urlError);
  const [sent, setSent] = useState<{ message: string; devVerifyUrl?: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ ok: boolean; signedIn?: boolean; message?: string; devVerifyUrl?: string }>('/api/business/login', {
        method: 'POST',
        json: mode === 'password' ? { email, password } : { email },
      });
      if (res.signedIn) {
        router.push('/business');
        router.refresh();
        return;
      }
      setSent({
        message: res.message ?? 'If an active account exists, a sign-in link has been sent.',
        devVerifyUrl: res.devVerifyUrl,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-lg px-5 py-20 md:py-28">
      <div className="text-center">
        <p className="eyebrow text-fiji">Fun Shot Business</p>
        <h1 className="mt-2.5 font-sans text-xl font-normal uppercase tracking-[0.24em] text-ink sm:text-2xl">
          Sign In to Your Kiosk
        </h1>
        <p className="mt-3 text-xs leading-[1.9] text-taupe sm:text-[13px]">
          Sign in with an emailed one-time magic link or your account password.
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
          <>
            <div className="mb-6 grid grid-cols-2 border border-hairline bg-mist p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('magic');
                  setError(null);
                }}
                className={`py-2 font-mono text-[10px] uppercase tracking-[0.18em] transition ${
                  mode === 'magic' ? 'bg-ink text-white' : 'text-taupe hover:text-ink'
                }`}
              >
                Magic Link
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('password');
                  setError(null);
                }}
                className={`py-2 font-mono text-[10px] uppercase tracking-[0.18em] transition ${
                  mode === 'password' ? 'bg-ink text-white' : 'text-taupe hover:text-ink'
                }`}
              >
                Password
              </button>
            </div>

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

              {mode === 'password' && (
                <div>
                  <label htmlFor="login-password" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="field mt-2"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="fiji-btn min-h-[48px] w-full">
                {busy
                  ? mode === 'password'
                    ? 'Signing In…'
                    : 'Sending Link…'
                  : mode === 'password'
                    ? 'Sign In →'
                    : 'Send Sign-In Link →'}
              </button>

              <p className="text-center text-xs text-taupe">
                New venue?{' '}
                <Link href="/business/signup" className="text-fiji underline underline-offset-4 hover:text-ink">
                  Create a free kiosk account
                </Link>
              </p>
            </form>
          </>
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
