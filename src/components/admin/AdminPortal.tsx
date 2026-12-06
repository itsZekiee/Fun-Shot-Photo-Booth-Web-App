'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import { AnalyticsModule } from './AnalyticsModule';
import { FeedbackGalleryModule } from './FeedbackGalleryModule';
import { FrameTemplatesModule } from './FrameTemplatesModule';

type Tab = 'analytics' | 'feedback' | 'frames';

const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: 'analytics', label: 'Product & Funnel Analytics', sub: 'Sessions, exports & TTL health' },
  { id: 'feedback', label: 'Feedback & Gallery', sub: 'Inbox, CSV export & moderation' },
  { id: 'frames', label: 'Frame Templates', sub: 'Upload PNG/WebP & verify 8 slots' },
];

export function AdminPortal() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('analytics');
  const [signingOut, setSigningOut] = useState(false);

  const logout = async () => {
    setSigningOut(true);
    try {
      await api('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/');
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-10">
      <header className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">fun shot · studio vault (private)</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink md:text-5xl">Operations & Studio Control</h1>
          <p className="mt-1.5 text-xs text-ink/60">
            HttpOnly session active · Zero public discoverability · Changes publish directly to PostgreSQL
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={logout}
            disabled={signingOut}
            className="ghost-btn px-4 py-2 text-xs"
          >
            {signingOut ? 'Signing out…' : 'Lock & Sign Out'}
          </button>
        </div>
      </header>

      <nav aria-label="Admin modules" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? 'border-ink bg-ink text-white shadow-card'
                  : 'border-hairline bg-white text-ink hover:border-ink/40'
              }`}
            >
              <p className="text-xs font-semibold">{t.label}</p>
              <p className={`mt-0.5 text-[11px] ${active ? 'text-white/70' : 'text-ink/55'}`}>{t.sub}</p>
            </button>
          );
        })}
      </nav>

      <main className="mt-8">
        {tab === 'analytics' && <AnalyticsModule />}
        {tab === 'feedback' && <FeedbackGalleryModule />}
        {tab === 'frames' && <FrameTemplatesModule />}
      </main>
    </div>
  );
}
