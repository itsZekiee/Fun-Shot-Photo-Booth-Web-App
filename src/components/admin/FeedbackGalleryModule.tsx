'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client/api';
import type { AdminFeedbackItem, AdminFeedbackResponse, AdminGalleryItem } from '@/lib/server/admin';

type FilterTab = 'all' | '5star' | 'low' | 'gallery' | 'pending';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All Feedback' },
  { id: '5star', label: '5-Star' },
  { id: 'low', label: 'Bug Reports / Low Ratings' },
  { id: 'gallery', label: 'Gallery Opt-Ins' },
  { id: 'pending', label: 'Pending Review' },
];

function csvEscape(v: unknown): string {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FeedbackGalleryModule() {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<AdminFeedbackResponse | null>(null);
  const [gallery, setGallery] = useState<AdminGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<{ url: string; title: string; slug: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ filter, search });
      const [fb, gal] = await Promise.all([
        api<AdminFeedbackResponse>(`/api/admin/feedback?${qs.toString()}`),
        api<{ items: AdminGalleryItem[] }>('/api/admin/gallery'),
      ]);
      setFeedback(fb);
      setGallery(gal.items ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load feedback & gallery.');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const t = setTimeout(() => void load(), search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const toggleReviewed = async (item: AdminFeedbackItem) => {
    setBusyId(item.id);
    try {
      await api(`/api/admin/feedback/${item.id}`, {
        method: 'PATCH',
        json: { reviewed: !item.reviewedAt },
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const removeFeedback = async (id: string) => {
    if (!confirm('Delete this feedback entry permanently?')) return;
    setBusyId(id);
    try {
      await api(`/api/admin/feedback/${id}`, { method: 'DELETE' });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const togglePin = async (item: AdminGalleryItem) => {
    setBusyId(item.id);
    try {
      await api(`/api/admin/gallery/${item.id}`, {
        method: 'PATCH',
        json: { pinned: !item.pinned },
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const hideFromGallery = async (item: AdminGalleryItem) => {
    if (!confirm(`Remove "${item.displayName || item.shareSlug}" from the public Community Gallery?`)) return;
    setBusyId(item.id);
    try {
      await api(`/api/admin/gallery/${item.id}`, { method: 'DELETE' });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const purgeSession = async (item: AdminGalleryItem) => {
    if (
      !confirm(
        `PERMANENTLY PURGE session "${item.shareSlug}" and ALL its storage assets (raw captures, custom frame, gallery strip, and feedback)? This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusyId(item.id);
    try {
      await api(`/api/admin/gallery/${item.id}?purgeSessionId=${encodeURIComponent(item.sessionId)}`, {
        method: 'DELETE',
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const exportJson = () => {
    if (!feedback) return;
    downloadFile(
      JSON.stringify(feedback.items, null, 2),
      `funshot-feedback-${filter}-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    );
  };

  const exportCsv = () => {
    if (!feedback) return;
    const headers = [
      'id',
      'createdAt',
      'rating',
      'displayName',
      'shareSlug',
      'frameTemplateId',
      'tags',
      'comment',
      'consentPublicGallery',
      'thankYouEmailSentAt',
      'reviewedAt',
    ];
    const rows = feedback.items.map((it) =>
      [
        it.id,
        it.createdAt,
        it.rating,
        it.displayName ?? '',
        it.shareSlug,
        it.frameTemplateId,
        it.tags.join('; '),
        it.comment ?? '',
        it.consentPublicGallery,
        it.thankYouEmailSentAt ?? '',
        it.reviewedAt ?? '',
      ]
        .map(csvEscape)
        .join(','),
    );
    downloadFile(
      [headers.join(','), ...rows].join('\n'),
      `funshot-feedback-${filter}-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8',
    );
  };

  const summary = feedback?.summary;

  return (
    <div className="space-y-10">
      {error && (
        <div className="panel border-pop/40 bg-pop/5 text-xs text-pop">{error}</div>
      )}

      {/* Summary Metrics + Tag Distribution */}
      {summary && (
        <div className="grid gap-4 md:grid-cols-4">
          <div className="panel">
            <p className="eyebrow">average rating</p>
            <p className="mt-2 font-display text-4xl font-semibold text-ink">
              {summary.avgRating.toFixed(2)} <span className="text-lg text-ink/40">/ 5</span>
            </p>
            <p className="mt-1.5 text-[11px] text-ink/55">
              {summary.totalCount} total · {summary.fiveStarCount} five-star
            </p>
          </div>

          <div className="panel">
            <p className="eyebrow">triage queue</p>
            <p className="mt-2 font-display text-4xl font-semibold text-ink">{summary.pendingReviewCount}</p>
            <p className="mt-1.5 text-[11px] text-ink/55">
              Pending review · {summary.lowRatingCount} low / bug reports
            </p>
          </div>

          <div className="panel md:col-span-2">
            <p className="eyebrow">experience tag distribution</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {summary.tagDistribution.length === 0 ? (
                <span className="text-xs text-ink/55">No tags submitted yet.</span>
              ) : (
                summary.tagDistribution.map((t) => (
                  <span
                    key={t.tag}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-cream/60 px-3 py-1 text-xs text-ink"
                  >
                    <span>{t.tag}</span>
                    <span className="font-mono text-[11px] font-semibold text-ink/60">{t.count}</span>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Feedback Inbox */}
      <section className="panel space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="eyebrow">session_feedback</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">Feedback Inbox</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void load()} disabled={loading} className="ghost-btn px-3.5 py-2 text-xs">
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <button type="button" onClick={exportCsv} disabled={!feedback?.items.length} className="ghost-btn px-3.5 py-2 text-xs">
              Export CSV
            </button>
            <button type="button" onClick={exportJson} disabled={!feedback?.items.length} className="ghost-btn px-3.5 py-2 text-xs">
              Export JSON
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((t) => (
              <button key={t.id} type="button" className="chip" data-on={filter === t.id} onClick={() => setFilter(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search comment, name, slug, tag…"
            className="w-full rounded-xl border border-hairline bg-cream/40 px-3.5 py-2 text-xs text-ink outline-none focus:border-ink lg:w-72"
          />
        </div>

        {loading && !feedback ? (
          <p className="py-10 text-center text-xs text-ink/55">Loading feedback…</p>
        ) : !feedback?.items.length ? (
          <p className="py-10 text-center text-xs text-ink/55">No feedback matches this filter.</p>
        ) : (
          <div className="divide-y divide-hairline">
            {feedback.items.map((item) => (
              <article key={item.id} className="flex flex-col justify-between gap-4 py-4 md:flex-row md:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ink" aria-label={`${item.rating} out of 5 stars`}>
                      {'★'.repeat(item.rating)}
                      <span className="text-ink/25">{'★'.repeat(5 - item.rating)}</span>
                    </span>
                    <span className="text-xs font-semibold text-ink">{item.displayName || 'Anonymous'}</span>
                    <span className="rounded bg-cream px-2 py-0.5 font-mono text-[10px] text-ink/70">/{item.shareSlug}</span>
                    <span className="rounded bg-cream px-2 py-0.5 font-mono text-[10px] text-ink/60">{item.frameTemplateId}</span>
                    {item.consentPublicGallery && (
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium text-white">Gallery Opt-In</span>
                    )}
                    {item.thankYouEmailSentAt && (
                      <span className="rounded-full border border-hairline px-2 py-0.5 text-[10px] text-ink/70">
                        Thank-You Sent
                      </span>
                    )}
                    {item.reviewedAt && (
                      <span className="rounded-full border border-ink/20 bg-cream/80 px-2 py-0.5 text-[10px] text-ink/70">
                        Reviewed
                      </span>
                    )}
                  </div>

                  {item.comment && <p className="max-w-3xl text-sm leading-relaxed text-ink/85">{item.comment}</p>}

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {item.tags.map((tag) => (
                      <span key={tag} className="rounded-full border border-hairline px-2.5 py-0.5 text-[10px] text-ink/65">
                        {tag}
                      </span>
                    ))}
                    <span className="ml-1 font-mono text-[10px] text-ink/45">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {item.galleryCompositeUrl && (
                    <button
                      type="button"
                      className="ghost-btn px-3 py-1.5 text-[11px]"
                      onClick={() =>
                        setPreviewItem({
                          url: item.galleryCompositeUrl!,
                          title: item.displayName || item.shareSlug,
                          slug: item.shareSlug,
                        })
                      }
                    >
                      Preview Strip
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    className="ghost-btn px-3 py-1.5 text-[11px]"
                    onClick={() => toggleReviewed(item)}
                  >
                    {item.reviewedAt ? 'Unmark Reviewed' : 'Mark Reviewed'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    className="rounded-full border border-pop/35 px-3 py-1.5 text-[11px] font-medium text-pop transition hover:bg-pop hover:text-white"
                    onClick={() => removeFeedback(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Community Gallery Moderation */}
      <section className="panel space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="eyebrow">public_gallery_items</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              Community Gallery Moderation ({gallery.length})
            </h2>
          </div>
        </div>

        {gallery.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink/55">No opted-in strips are currently published in the gallery.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((g) => (
              <div key={g.id} className="flex flex-col justify-between rounded-2xl border border-hairline bg-cream/30 p-3.5">
                <div>
                  <button
                    type="button"
                    onClick={() => setPreviewItem({ url: g.url, title: g.displayName || g.shareSlug, slug: g.shareSlug })}
                    className="group relative block w-full overflow-hidden rounded-lg bg-white shadow-card"
                  >
                    <img
                      src={g.url}
                      alt={g.displayName || `Strip ${g.shareSlug}`}
                      className="aspect-[3/8] w-full object-cover transition group-hover:scale-[1.02]"
                    />
                    {g.pinned && (
                      <span className="absolute left-2 top-2 rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Pinned #{g.featuredSlotIndex}
                      </span>
                    )}
                  </button>
                  <div className="mt-3">
                    <p className="truncate text-xs font-semibold text-ink">{g.displayName || 'Anonymous'}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink/55">
                      /{g.shareSlug} · {g.frameTemplateId}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === g.id}
                    onClick={() => togglePin(g)}
                    className="ghost-btn flex-1 px-2.5 py-1.5 text-[11px]"
                  >
                    {g.pinned ? 'Unpin' : 'Pin Featured'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === g.id}
                    onClick={() => hideFromGallery(g)}
                    className="ghost-btn px-2.5 py-1.5 text-[11px]"
                  >
                    Hide
                  </button>
                  <button
                    type="button"
                    disabled={busyId === g.id}
                    onClick={() => purgeSession(g)}
                    className="w-full rounded-full border border-pop/35 px-2.5 py-1.5 text-[11px] font-medium text-pop transition hover:bg-pop hover:text-white"
                  >
                    Purge Session & Assets
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 1200x3200 Strip Lightbox Preview */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="flex max-h-[92vh] max-w-md flex-col items-center gap-3 rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-ink">{previewItem.title}</p>
                <p className="font-mono text-[11px] text-ink/55">1200 × 3200 px · /{previewItem.slug}</p>
              </div>
              <button type="button" className="ghost-btn px-3 py-1 text-xs" onClick={() => setPreviewItem(null)}>
                Close
              </button>
            </div>
            <div className="overflow-y-auto rounded-lg border border-hairline">
              <img src={previewItem.url} alt={previewItem.title} className="max-h-[75vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
