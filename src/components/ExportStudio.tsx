'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/client/api';
import { decodeUrl, playSnippet } from '@/lib/client/audio';
import { columnUrls, type SessionView, type Track } from '@/lib/client/types';
import { useImages, useSingleImage } from '@/lib/client/useImages';
import { getLayoutManifest } from '@/lib/frames/geometry';
import { loadThemeFonts, renderStrip, type StripState } from '@/lib/frames/render';
import { getTheme } from '@/lib/frames/themes';
import { FILTER_LABELS } from '@/lib/ids';
import { downloadBlob, exportComposite, exportJpg, exportMp4, exportPng, type ExportFormat } from '@/lib/media/export';
import { FeedbackModal } from './FeedbackModal';
import { StripCanvas } from './StripCanvas';
import { ThermalPrintModal } from './ThermalPrintModal';

interface Props {
  slug: string;
  session: SessionView;
  onDeleted: () => void;
}

/**
 * Read-only Export Studio on /b/[shareSlug]:
 * Uses Person 1's locked frame, custom PNG overlay, typography, filter, and song.
 * Both partners can preview the strip + attached song, export PNG / JPG / MP4,
 * submit feedback / opt into the Community Gallery, or permanently delete the strip.
 */
export function ExportStudio({ slug, session, onDeleted }: Props) {
  const theme = getTheme(session.frameTemplateId);
  const filter = session.filterPreset;
  const header = session.customTexts.header ?? theme.defaults.header;
  const footer = session.customTexts.footer ?? theme.defaults.footer;
  const fontFamily = session.customTexts.fontFamily ?? theme.defaults.fontFamily;
  const fontSize = session.customTexts.fontSize ?? theme.defaults.fontSize;
  const textColor = session.customTexts.textColor ?? theme.defaults.textColor;
  const align = session.customTexts.align ?? theme.defaults.align;
  const customFrameMode = session.customTexts.customFrameMode ?? 'cutout';

  const [song, setSong] = useState<{ title: string; buffer: AudioBuffer } | null>(null);
  const [playing, setPlaying] = useState(false);
  const stopAudioRef = useRef<(() => void) | null>(null);

  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);
  const [thermalOpen, setThermalOpen] = useState(false);
  const prompted = useRef(false);

  const manifest = getLayoutManifest(session.frameTemplateId);
  const leftImgs = useImages(columnUrls(session.frames, 'LEFT', manifest.rows));
  const rightImgs = useImages(columnUrls(session.frames, 'RIGHT', manifest.rows));
  const customFrameImg = useSingleImage(session.dynamicTemplate?.overlayImageUrl ?? session.customFrameUrl);
  const date = useMemo(() => (session.p2CompletedAt ? new Date(session.p2CompletedAt) : new Date()), [session.p2CompletedAt]);

  useEffect(() => {
    setFeedbackDone(localStorage.getItem(`funshot:feedback:${slug}`) === '1');
    void loadThemeFonts(session.frameTemplateId, fontFamily);
  }, [slug, session.frameTemplateId, fontFamily]);

  // Load Person 1's locked song track (if attached) for playback preview & MP4 export
  useEffect(() => {
    if (!session.music.trackId) {
      setSong(null);
      return;
    }
    let alive = true;
    api<{ tracks: Track[] }>('/api/music')
      .then(async (r) => {
        const match = r.tracks.find((t) => t.id === session.music.trackId);
        if (!match || !alive) return;
        const buffer = await decodeUrl(match.audioUrl);
        if (alive) setSong({ title: match.title, buffer });
      })
      .catch(() => {});
    return () => {
      alive = false;
      stopAudioRef.current?.();
    };
  }, [session.music.trackId]);

  const state: StripState = useMemo(
    () => ({
      themeId: session.frameTemplateId,
      filter,
      left: leftImgs,
      right: rightImgs,
      header,
      footer,
      fontFamily,
      fontSize,
      textColor,
      align,
      showDateStamp: session.showDateStamp,
      date,
      songTitle: song?.title ?? null,
      customFrameImage: customFrameImg,
      customFrameMode,
      frameBgColor: session.frameBgColor,
    }),
    [
      session.frameTemplateId,
      filter,
      leftImgs,
      rightImgs,
      header,
      footer,
      fontFamily,
      fontSize,
      textColor,
      align,
      session.showDateStamp,
      date,
      song?.title,
      customFrameImg,
      customFrameMode,
      session.frameBgColor,
    ],
  );

  const togglePreview = () => {
    if (!song) return;
    if (playing) {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      setPlaying(false);
      return;
    }
    setPlaying(true);
    stopAudioRef.current = playSnippet(song.buffer, session.music.startSec, session.music.durationSec, () => {
      setPlaying(false);
      stopAudioRef.current = null;
    });
  };

  const maybePrompt = () => {
    if (!prompted.current && !feedbackDone) {
      prompted.current = true;
      setTimeout(() => setFeedbackOpen(true), 600);
    }
  };

  const run = async (fmt: ExportFormat) => {
    setBusy(fmt);
    setError(null);
    setProgress(null);
    try {
      await loadThemeFonts(session.frameTemplateId, fontFamily);
      const base = `fun-shot-${slug}`;
      if (fmt === 'png') downloadBlob(await exportPng(state), `${base}.png`);
      else if (fmt === 'jpg') downloadBlob(await exportJpg(state), `${base}.jpg`);
      else {
        const clip = song
          ? { buffer: song.buffer, startSec: session.music.startSec, durationSec: session.music.durationSec }
          : null;
        downloadBlob(await exportMp4(state, clip, (pct, label) => setProgress({ pct, label })), `${base}.mp4`);
      }
      void fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'strip_exported',
          format: fmt,
          hasSong: !!song,
          themeId: session.frameTemplateId,
        }),
        keepalive: true,
      }).catch(() => {});
      maybePrompt();
    } catch (e: any) {
      setError(`Export failed: ${e?.message ?? e}`);
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const del = useCallback(async () => {
    await api(`/api/b/${slug}`, { method: 'DELETE' });
    onDeleted();
  }, [slug, onDeleted]);

  const ready = leftImgs.every(Boolean) && rightImgs.every(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-5 sm:py-10 md:px-10">
      <p className="eyebrow">export studio · completed</p>
      <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl md:text-5xl">Your photo strip is ready</h1>

      <div className="mt-6 grid gap-6 sm:mt-10 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-hairline bg-white p-4 shadow-card sm:p-5">
            <div
              className={`mx-auto overflow-hidden rounded-[4px] shadow-soft ${
                manifest.orientation === 'landscape' ? 'max-w-[340px] sm:max-w-[380px]' : 'max-w-[235px] sm:max-w-[300px] lg:max-w-[320px]'
              }`}
            >
              <StripCanvas state={state} scale={manifest.orientation === 'landscape' ? 0.25 : 0.3} label="Your final strip" />
            </div>
          </div>
          <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-widest text-ink/50">
            {manifest.canvasW} × {manifest.canvasH} · {theme.name}
          </p>
        </div>

        <div className="space-y-6">
          {/* Read-only locked customization summary */}
          <section className="panel space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Style &amp; soundtrack</h2>
              <span className="rounded-full border border-hairline bg-cream px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-ink/60">
                Locked by Person 1
              </span>
            </div>

            <dl className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-2xl border border-hairline bg-cream/60 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink/50">Frame</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {theme.name}
                  {session.frameTemplateId === 'custom_upload'
                    ? ` (${customFrameMode === 'cutout' ? 'Cutout Overlay' : 'Border Frame'})`
                    : ''}
                </dd>
              </div>
              <div className="rounded-2xl border border-hairline bg-cream/60 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink/50">Filter</dt>
                <dd className="mt-1 font-semibold text-ink">{FILTER_LABELS[filter]}</dd>
              </div>
              <div className="rounded-2xl border border-hairline bg-cream/60 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink/50">Typography</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {fontFamily} · {fontSize}px · {align}
                </dd>
              </div>
              <div className="rounded-2xl border border-hairline bg-cream/60 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink/50">Soundtrack</dt>
                <dd className="mt-1 flex items-center justify-between gap-2 font-semibold text-ink">
                  <span className="truncate">
                    {song ? `♪ ${song.title} (${session.music.durationSec}s)` : 'No song attached'}
                  </span>
                  {song && (
                    <button type="button" className="chip px-2.5 py-1 text-[10px]" onClick={togglePreview}>
                      {playing ? '■ Stop' : '▶ Play'}
                    </button>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className="panel">
            <h2 className="text-sm font-semibold">Download</h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
              <button type="button" className="pill-btn min-h-[48px] px-4 sm:px-7" disabled={!!busy || !ready} onClick={() => run('png')}>
                {busy === 'png' ? 'Rendering…' : 'PNG · lossless'}
              </button>
              <button type="button" className="pill-btn min-h-[48px] px-4 sm:px-7" disabled={!!busy || !ready} onClick={() => run('jpg')}>
                {busy === 'jpg' ? 'Rendering…' : 'JPG'}
              </button>
              <button type="button" className="pop-btn col-span-2 min-h-[48px] sm:col-span-1 sm:px-7" disabled={!!busy || !ready} onClick={() => run('mp4')}>
                {busy === 'mp4' ? 'Encoding…' : song ? 'MP4 + song' : 'MP4'}
              </button>
              <button
                type="button"
                className="ghost-btn col-span-2 min-h-[48px] sm:col-span-1 sm:px-6"
                disabled={!!busy || !ready}
                onClick={() => setThermalOpen(true)}
              >
                Print Receipt (58/80mm)
              </button>
            </div>
            {progress && (
              <div className="mt-4" aria-live="polite">
                <div className="h-2 overflow-hidden rounded-full bg-blush">
                  <div className="h-full rounded-full bg-pop transition-all" style={{ width: `${progress.pct}%` }} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-ink/55">
                  {progress.label} · {Math.round(progress.pct)}%
                </p>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-pop">
                {error}
              </p>
            )}
            <p className="mt-3 text-[11px] text-ink/45">
              MP4 is H.264 + AAC (yuv420p, {manifest.mp4W}×{manifest.mp4H}), encoded client-side with ffmpeg.wasm (with automatic single-threaded mobile fallback).
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="ghost-btn" onClick={() => setFeedbackOpen(true)}>
              {feedbackDone ? 'Feedback sent ✓' : 'Share feedback / join gallery'}
            </button>
            <button
              type="button"
              className="text-xs font-medium text-ink/55 underline hover:text-pop"
              onClick={async () => {
                if (confirm('Delete this strip permanently? This removes the captures, feedback and any gallery entry.')) await del();
              }}
            >
              Delete Strip Permanently
            </button>
          </div>
        </div>
      </div>

      <FeedbackModal
        open={feedbackOpen}
        slug={slug}
        hasHostEmail={!!session.hasHostEmail || !!session.p1Email}
        onClose={() => setFeedbackOpen(false)}
        onSubmitted={() => {
          localStorage.setItem(`funshot:feedback:${slug}`, '1');
          setFeedbackDone(true);
        }}
        onDelete={del}
        buildComposite={async () => {
          await loadThemeFonts(session.frameTemplateId, fontFamily);
          return exportComposite(state);
        }}
      />
      <ThermalPrintModal
        open={thermalOpen}
        onClose={() => setThermalOpen(false)}
        buildSourceCanvas={async () => {
          await loadThemeFonts(session.frameTemplateId, fontFamily);
          const canvas = document.createElement('canvas');
          renderStrip(canvas, state, 1);
          return canvas;
        }}
        footer={{
          shopName: header || 'FUN SHOT',
          dateText: date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
          promoMessage: footer || null,
          qrUrl: typeof window !== 'undefined' ? `${window.location.origin}/b/${slug}` : null,
        }}
        onPrinted={({ widthMm, ditherMode, method }) => {
          void fetch('/api/analytics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              event: 'thermal_print_triggered',
              widthMm,
              ditherMode,
              method,
              themeId: session.frameTemplateId,
            }),
            keepalive: true,
          }).catch(() => {});
        }}
      />
    </div>
  );
}
