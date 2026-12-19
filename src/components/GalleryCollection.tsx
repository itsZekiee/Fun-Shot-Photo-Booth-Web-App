'use client';
import Link from 'next/link';
import { useState } from 'react';
import { BUILTIN_THEME_LIST, THEME_LIST, getTheme } from '@/lib/frames/themes';
import type { GalleryItem } from '@/lib/server/booth';
import { SampleStrip } from './StripCanvas';

export function GalleryCollection({ items }: { items: GalleryItem[] }) {
  const [selectedTheme, setSelectedTheme] = useState<string>('all');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const filtered =
    selectedTheme === 'all' ? items : items.filter((item) => item.frameTemplateId === selectedTheme);

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-10">
      <div className="flex flex-col items-start justify-between gap-6 border-b border-hairline pb-10 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">community gallery · all opted-in strips</p>
          <h1 className="mt-3 font-display text-5xl font-semibold md:text-6xl">Captured Together</h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink/70">
            A living collection of dual-column photostrips shared by friends and long-distance duos across{' '}
            <strong>funshot</strong>. Every strip here was explicitly opted in after export.
          </p>
        </div>
        <Link href="/booth" className="pill-btn shrink-0 px-8 py-4">
          Shoot Your Strip →
        </Link>
      </div>

      {/* Theme filter pills */}
      {items.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="chip"
            data-on={selectedTheme === 'all'}
            onClick={() => setSelectedTheme('all')}
          >
            All ({items.length})
          </button>
          {THEME_LIST.map((t) => {
            const count = items.filter((i) => i.frameTemplateId === t.id).length;
            if (count === 0) return null;
            return (
              <button
                key={t.id}
                type="button"
                className="chip"
                data-on={selectedTheme === t.id}
                onClick={() => setSelectedTheme(t.id)}
              >
                {t.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {filtered.length > 0 ? (
        <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, i) => (
            <li key={item.id} className="group">
              <button
                type="button"
                onClick={() => setLightbox(item)}
                className="grid w-full place-items-center rounded-3xl border border-hairline bg-white px-8 py-10 shadow-card transition duration-300 group-hover:-translate-y-1 group-hover:border-ink/35"
                aria-label={`Inspect strip${item.displayName ? ` by ${item.displayName}` : ''}`}
              >
                <div
                  className="max-w-[260px] w-full overflow-hidden rounded-[4px] border border-hairline shadow-soft transition duration-300 group-hover:rotate-0"
                  style={{ transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={`Community photo strip${item.displayName ? ` by ${item.displayName}` : ''}`}
                    crossOrigin="anonymous"
                    loading="lazy"
                    className="block max-h-[380px] w-auto mx-auto h-auto max-w-full object-contain"
                  />
                </div>
              </button>
              <div className="mt-3 flex items-center justify-between px-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">
                <span>{item.displayName ? `@${item.displayName.replace(/^@/, '')}` : 'a funshot duo'}</span>
                <span>{getTheme(item.frameTemplateId).name}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-12 rounded-3xl border border-hairline bg-white p-8 text-center md:p-12">
          <p className="eyebrow">be the first duo featured</p>
          <h2 className="mt-3 font-display text-3xl font-semibold">No community strips yet</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink/65">
            Complete a 2×4 photobooth session with a friend and check the opt-in consent box after downloading to feature your strip here.
          </p>
          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {BUILTIN_THEME_LIST.slice(0, 3).map((t, i) => (
              <li key={t.id} className="grid place-items-center rounded-2xl border border-hairline bg-cream/70 py-8">
                <div
                  className="w-[155px] overflow-hidden rounded-[4px] shadow-soft"
                  style={{ transform: `rotate(${i % 2 ? 2 : -2}deg)` }}
                >
                  <SampleStrip themeId={t.id} scale={0.2} />
                </div>
              </li>
            ))}
          </ul>
          <Link href="/booth" className="pill-btn mt-9 px-9 py-4">
            Start Booth →
          </Link>
        </div>
      )}

      {/* Full-size strip inspection modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && setLightbox(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Community strip preview"
            className="relative max-h-[92vh] overflow-y-auto rounded-3xl border border-hairline bg-cream p-5 shadow-soft"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close preview"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-hairline bg-white text-lg text-ink shadow"
            >
              ×
            </button>
            <div className="mx-auto w-[min(86vw,540px)] overflow-hidden rounded-[6px] shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.url}
                alt={`Full preview of community strip${lightbox.displayName ? ` by ${lightbox.displayName}` : ''}`}
                crossOrigin="anonymous"
                className="mx-auto block max-h-[75vh] w-auto max-w-full object-contain"
              />
            </div>
            <p className="mt-4 text-center font-mono text-xs uppercase tracking-[0.2em] text-ink/65">
              {lightbox.displayName ? `@${lightbox.displayName.replace(/^@/, '')}` : 'a funshot duo'} ·{' '}
              {getTheme(lightbox.frameTemplateId).name}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
