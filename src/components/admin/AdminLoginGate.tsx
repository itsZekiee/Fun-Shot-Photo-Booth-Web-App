'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/client/api';

export function AdminLoginGate({
  gateKey,
  requiresPasswordHash,
}: {
  gateKey: string;
  requiresPasswordHash: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/api/admin/auth/login', {
        method: 'POST',
        json: { gateKey, password: password.trim() },
      });
      // Strip ?key=... from the URL bar once the HttpOnly cookie is issued
      router.replace('/studio-vault');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-5 py-16">
      <div className="panel space-y-6">
        <div>
          <p className="eyebrow">studio vault · restricted access</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Admin Verification</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink/65">
            {requiresPasswordHash
              ? 'Enter your admin password to mint an HttpOnly session cookie (12h TTL).'
              : 'Re-enter your Admin Access Key to mint an HttpOnly session cookie (12h TTL).'}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-ink/75">
              {requiresPasswordHash ? 'Admin password' : 'Admin access key'}
            </span>
            <input
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••••••"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-cream/40 px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl border border-pop/30 bg-pop/5 px-3.5 py-2.5 text-xs text-pop">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy || !password.trim()} className="pill-btn w-full py-3.5 text-sm">
            {busy ? 'Verifying…' : 'Unlock Studio Vault'}
          </button>
        </form>
      </div>
    </div>
  );
}
