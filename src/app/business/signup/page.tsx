'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ApiClientError } from '@/lib/client/api';
import { BUSINESS_TYPE_LABELS, BUSINESS_TYPES, type BusinessType } from '@/lib/ids';

function slugify(v: string) {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export default function BusinessSignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('cafe');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    slug: string;
    email: string;
    provider: string;
    sent: boolean;
    signedIn: boolean;
    devVerifyUrl?: string;
    emailWarning?: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{
        business: { slug: string; ownerEmail: string };
        provider: string;
        sent: boolean;
        signedIn?: boolean;
        devVerifyUrl?: string;
        emailWarning?: string;
      }>('/api/business/signup', {
        method: 'POST',
        json: {
          name,
          slug: slug || slugify(name),
          ownerEmail,
          password: password.length > 0 ? password : undefined,
          businessType,
          websiteUrl: websiteUrl.trim() || undefined,
        },
      });
      if (res.signedIn) {
        router.push('/business');
        router.refresh();
        return;
      }
      setDone({
        slug: res.business.slug,
        email: res.business.ownerEmail,
        provider: res.provider,
        sent: res.sent,
        signedIn: !!res.signedIn,
        devVerifyUrl: res.devVerifyUrl,
        emailWarning: res.emailWarning,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not create business account.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <section className="mx-auto max-w-xl px-5 py-20 md:py-28">
        <div className="border border-hairline bg-white p-8 text-center shadow-card sm:p-10">
          <p className="eyebrow text-fiji">Kiosk Ready Immediately</p>
          <h1 className="mt-3 font-sans text-xl font-normal uppercase tracking-[0.22em] text-ink sm:text-2xl">
            Check Your Email
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-taupe">
            Your business kiosk at <strong className="font-mono text-ink">/kiosk/{done.slug}</strong> is active right now.
            We sent a single-use magic sign-in link to <strong className="text-ink">{done.email}</strong> (expires in 15 minutes).
          </p>

          {done.devVerifyUrl && (
            <div className="mt-6 border border-fiji/30 bg-mist p-4 text-left">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-fiji">
                Local Dev Mode (Console Email Fallback)
              </p>
              <p className="mt-1 text-xs text-taupe">
                No SMTP or Resend key is configured locally. Use this one-click link to verify and open your dashboard:
              </p>
              <a href={done.devVerifyUrl} className="fiji-btn mt-3 w-full text-center">
                Verify &amp; Open Dashboard →
              </a>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href={`/kiosk/${done.slug}`} className="fiji-outline-btn">
              Preview Kiosk →
            </Link>
            <Link href="/business/login" className="text-xs uppercase tracking-[0.2em] text-taupe underline underline-offset-4 hover:text-fiji">
              Resend Link
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-5 py-16 md:py-24">
      <div className="text-center">
        <p className="eyebrow text-fiji">Instant Self-Serve · No Approval Wait</p>
        <h1 className="mt-2.5 font-sans text-xl font-normal uppercase tracking-[0.24em] text-ink sm:text-2xl">
          Create a Fun Shot Business Kiosk
        </h1>
        <p className="mx-auto mt-3.5 max-w-lg text-xs leading-[1.9] text-taupe sm:text-[13px]">
          Launch an in-person tablet photobooth with custom branded frames, 58mm/80mm thermal receipt printing, and QR digital copies—activated immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 space-y-5 border border-hairline bg-white p-6 shadow-card sm:p-9">
        <div>
          <label htmlFor="biz-name" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
            Venue / Business Name *
          </label>
          <input
            id="biz-name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            placeholder="e.g. Matcha Club Café"
            className="field mt-2"
          />
        </div>

        <div>
          <label htmlFor="biz-slug" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
            Kiosk URL Slug *
          </label>
          <div className="mt-2 flex items-center border border-hairline bg-mist">
            <span className="px-3 font-mono text-xs text-taupe">/kiosk/</span>
            <input
              id="biz-slug"
              type="text"
              required
              minLength={3}
              maxLength={32}
              pattern="[a-z0-9][a-z0-9-]{2,31}"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
              }}
              placeholder="matcha-club"
              className="w-full bg-white px-3 py-2.5 font-mono text-sm text-ink outline-none focus:ring-1 focus:ring-fiji"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-taupe">3–32 lowercase letters, numbers, or hyphens.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-email" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
              Owner Email *
            </label>
            <input
              id="biz-email"
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="you@yourcafe.com"
              className="field mt-2"
            />
          </div>

          <div>
            <label htmlFor="biz-type" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
              Venue Type
            </label>
            <select
              id="biz-type"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value as BusinessType)}
              className="field mt-2"
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BUSINESS_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-password" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
              Password (Optional · 8+ chars)
            </label>
            <input
              id="biz-password"
              type="password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank for magic link only"
              className="field mt-2"
            />
          </div>

          <div>
            <label htmlFor="biz-website" className="block font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
              Website or Instagram (Optional)
            </label>
            <input
              id="biz-website"
              type="text"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yourcafe.com"
              className="field mt-2"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="fiji-btn min-h-[48px] w-full">
          {busy ? 'Creating Kiosk…' : 'Create Business Kiosk →'}
        </button>

        <p className="text-center text-xs text-taupe">
          Already have a kiosk account?{' '}
          <Link href="/business/login" className="text-fiji underline underline-offset-4 hover:text-ink">
            Sign in
          </Link>
        </p>
      </form>
    </section>
  );
}
