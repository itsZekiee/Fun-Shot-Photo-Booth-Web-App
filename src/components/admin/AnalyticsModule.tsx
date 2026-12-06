'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client/api';
import { FILTER_LABELS, type FilterId } from '@/lib/ids';
import type { AdminAnalyticsPayload } from '@/lib/server/admin';

type WindowKey = '24h' | '7d' | '30d' | 'all';

const WINDOW_LABELS: Record<WindowKey, string> = {
  '24h': 'Last 24h',
  '7d': 'Last 7d',
  '30d': 'Last 30d',
  all: 'All-Time',
};

export function AnalyticsModule() {
  const [data, setData] = useState<AdminAnalyticsPayload | null>(null);
  const [win, setWin] = useState<WindowKey>('30d');
  const [days, setDays] = useState<14 | 30>(14);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [cleanupMsg, setCleanupMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<AdminAnalyticsPayload>(`/api/admin/analytics?days=${days}`);
      setData(res);
    } catch (e: any) {
      setError(e?.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  const runCleanup = async () => {
    setCleaning(true);
    setCleanupMsg(null);
    try {
      const r = await api<{ expiredSessions: number; purgedFrames: number; deletedSessions: number }>(
        '/api/admin/cleanup',
        { method: 'POST' },
      );
      setCleanupMsg(
        `Cleanup complete: ${r.expiredSessions} expired, ${r.purgedFrames} raw frames purged, ${r.deletedSessions} empty sessions removed.`,
      );
      await load();
    } catch (e: any) {
      setCleanupMsg(`Cleanup failed: ${e?.message || 'unknown error'}`);
    } finally {
      setCleaning(false);
    }
  };

  if (loading && !data) {
    return <div className="panel py-16 text-center text-sm text-ink/60">Loading live PostgreSQL analytics…</div>;
  }

  if (error && !data) {
    return (
      <div className="panel space-y-3 py-10 text-center">
        <p className="text-sm text-pop">{error}</p>
        <button type="button" className="ghost-btn text-xs" onClick={load}>
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;
  const m = data.windows[win];
  const maxTrend = Math.max(1, ...data.dailyTrend.map((d) => d.sessions));
  const maxFrame = Math.max(1, ...data.popularFrames.map((f) => f.count));
  const maxFilter = Math.max(1, ...data.popularFilters.map((f) => f.count));

  return (
    <div className="space-y-8">
      {/* Window Selector + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['24h', '7d', '30d', 'all'] as WindowKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setWin(k)}
              className="chip"
              data-on={win === k}
            >
              {WINDOW_LABELS[k]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-ink/55">
          <span>Updated {new Date(data.generatedAt).toLocaleTimeString()}</span>
          <button type="button" onClick={load} disabled={loading} className="ghost-btn px-3 py-1.5 text-xs">
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="panel">
          <p className="eyebrow">sessions created</p>
          <p className="mt-2 font-display text-4xl font-semibold text-ink">{m.sessionsCreated.toLocaleString()}</p>
          <p className="mt-2 text-[11px] text-ink/55">
            24h: {data.windows['24h'].sessionsCreated} · 7d: {data.windows['7d'].sessionsCreated} · All: {data.windows.all.sessionsCreated}
          </p>
        </div>

        <div className="panel">
          <p className="eyebrow">p1 unlock rate</p>
          <p className="mt-2 font-display text-4xl font-semibold text-ink">{m.p1UnlockRate}%</p>
          <p className="mt-2 text-[11px] text-ink/55">
            {m.p1Locked} locked / {m.sessionsCreated} started
          </p>
        </div>

        <div className="panel">
          <p className="eyebrow">p2 completion rate</p>
          <p className="mt-2 font-display text-4xl font-semibold text-ink">{m.p2CompletionRate}%</p>
          <p className="mt-2 text-[11px] text-ink/55">
            {m.p2Joined} joined · {m.p2Completed} completed
          </p>
        </div>

        <div className="panel">
          <p className="eyebrow">emails delivered</p>
          <p className="mt-2 font-display text-4xl font-semibold text-ink">
            {m.invitesSent} <span className="text-lg font-normal text-ink/40">/</span> {m.thankYouEmailsSent}
          </p>
          <p className="mt-2 text-[11px] text-ink/55">Invite emails vs. Thank-You emails</p>
        </div>

        <div className="panel">
          <p className="eyebrow">exports & gallery</p>
          <p className="mt-2 font-display text-4xl font-semibold text-ink">{m.exportsTotal.toLocaleString()}</p>
          <p className="mt-2 text-[11px] text-ink/55">
            PNG {m.exportsPng} · JPG {m.exportsJpg} · MP4 {m.exportsMp4} · Opt-in {m.galleryOptInRate}%
          </p>
        </div>
      </div>

      {/* Daily Sessions & Completions Trend */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">daily funnel trend</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">Sessions Created vs. Completed Strips</h2>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="chip" data-on={days === 14} onClick={() => setDays(14)}>
              14 days
            </button>
            <button type="button" className="chip" data-on={days === 30} onClick={() => setDays(30)}>
              30 days
            </button>
          </div>
        </div>

        <div className="mt-6 flex h-52 items-end gap-1.5 overflow-x-auto pb-2">
          {data.dailyTrend.map((pt) => {
            const totalH = Math.round((pt.sessions / maxTrend) * 100);
            const compH = Math.round((pt.completed / maxTrend) * 100);
            return (
              <div
                key={pt.date}
                title={`${pt.date}: ${pt.sessions} created, ${pt.p1Locked} P1 locked, ${pt.completed} completed`}
                className="group flex min-w-[18px] flex-1 flex-col items-center gap-1"
              >
                <div className="relative flex h-40 w-full items-end justify-center gap-0.5 rounded-t bg-cream/60 px-0.5">
                  <div
                    className="w-1/2 rounded-t bg-ink/25 transition-all group-hover:bg-ink/45"
                    style={{ height: `${Math.max(pt.sessions ? 6 : 0, totalH)}%` }}
                  />
                  <div
                    className="w-1/2 rounded-t bg-ink transition-all group-hover:bg-pop"
                    style={{ height: `${Math.max(pt.completed ? 6 : 0, compH)}%` }}
                  />
                </div>
                <span className="font-mono text-[9px] text-ink/50">{pt.date.slice(5)}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-5 text-[11px] text-ink/60">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-ink/25" /> Sessions Created
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-ink" /> Completed Dual Strips
          </span>
        </div>
      </section>

      {/* Breakdowns: Frames, Filters, Music */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="panel space-y-4">
          <div>
            <p className="eyebrow">ranking</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-ink">Popular Frame Templates</h3>
          </div>
          {data.popularFrames.length === 0 ? (
            <p className="text-xs text-ink/55">No booth sessions recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.popularFrames.map((item) => (
                <li key={item.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono text-ink">{item.id}</span>
                    <span className="font-semibold text-ink/70">{item.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-cream">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${Math.round((item.count / maxFrame) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel space-y-4">
          <div>
            <p className="eyebrow">ranking</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-ink">Popular Filter Presets</h3>
          </div>
          {data.popularFilters.length === 0 ? (
            <p className="text-xs text-ink/55">No filter usage recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.popularFilters.map((item) => (
                <li key={item.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink">{FILTER_LABELS[item.id as FilterId] ?? item.id}</span>
                    <span className="font-semibold text-ink/70">{item.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-cream">
                    <div className="h-full rounded-full bg-ink/80" style={{ width: `${Math.round((item.count / maxFilter) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel space-y-4">
          <div>
            <p className="eyebrow">ranking</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-ink">Most Attached Music Tracks</h3>
          </div>
          {data.popularMusic.length === 0 ? (
            <p className="text-xs text-ink/55">No music tracks attached to sessions yet.</p>
          ) : (
            <ul className="divide-y divide-hairline">
              {data.popularMusic.map((track) => (
                <li key={track.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-ink">{track.title}</p>
                    <p className="text-[11px] text-ink/55">
                      {track.artist} · {track.moodTag}
                    </p>
                  </div>
                  <span className="rounded-full bg-cream px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
                    {track.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 48h TTL Health & Manual Cleanup */}
      <section className="panel flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div className="space-y-2">
          <p className="eyebrow">48h ttl retention health</p>
          <h3 className="font-display text-2xl font-semibold text-ink">Session Storage & Cleanup</h3>
          <div className="flex flex-wrap gap-4 pt-1 text-xs text-ink/75">
            <span>
              Active (&lt;48h): <strong className="text-ink">{data.sessionHealth.active}</strong>
            </span>
            <span>
              Expired (Pending Cleanup):{' '}
              <strong className={data.sessionHealth.expiredPendingCleanup > 0 ? 'text-pop' : 'text-ink'}>
                {data.sessionHealth.expiredPendingCleanup}
              </strong>
            </span>
            <span>
              Archived Expired: <strong className="text-ink">{data.sessionHealth.expiredArchived}</strong>
            </span>
            <span>
              Raw Frames Stored: <strong className="text-ink">{data.sessionHealth.totalStoredFrames}</strong>
            </span>
            <span>
              Public Gallery Strips: <strong className="text-ink">{data.sessionHealth.publicGalleryCount}</strong>
            </span>
          </div>
          {cleanupMsg && <p className="pt-1 text-xs font-medium text-ink">{cleanupMsg}</p>}
        </div>

        <button
          type="button"
          onClick={runCleanup}
          disabled={cleaning}
          className="pill-btn shrink-0 px-6 py-3 text-xs"
        >
          {cleaning ? 'Running cleanup…' : 'Run TTL Cleanup Now'}
        </button>
      </section>
    </div>
  );
}
