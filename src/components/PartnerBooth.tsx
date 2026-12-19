'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiClientError, api, putToStorage, type Presigned } from '@/lib/client/api';
import { columnUrls, type SessionView } from '@/lib/client/types';
import { useImages, useSingleImage } from '@/lib/client/useImages';
import { getLayoutManifest } from '@/lib/frames/geometry';
import { getTheme } from '@/lib/frames/themes';
import { getThemeRowCount, type FilterId } from '@/lib/ids';
import { ColumnShooter } from './ColumnShooter';
import { ExportStudio } from './ExportStudio';
import { StripCanvas } from './StripCanvas';

type Problem = { kind: 'locked' | 'missing' | 'expired' | 'error' | 'deleted'; message: string };

export function PartnerBooth({ slug }: { slug: string }) {
  const [session, setSession] = useState<SessionView | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [local, setLocal] = useState<Record<number, string>>({});
  const [pending, setPending] = useState<Record<number, boolean>>({});
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    try {
      setSession(await api<SessionView>(`/api/b/${slug}`));
      setProblem(null);
    } catch (e) {
      if (e instanceof ApiClientError) {
        if (e.status === 403) return setProblem({ kind: 'locked', message: e.message });
        if (e.status === 404) return setProblem({ kind: 'missing', message: 'This booth link does not exist or has already been removed.' });
        if (e.status === 410)
          return setProblem({ kind: 'expired', message: 'This booth expired — raw captures are automatically deleted 48 hours after starting.' });
      }
      setProblem({ kind: 'error', message: (e as Error).message });
    }
  }, [slug]);

  useEffect(() => void load(), [load]);

  useEffect(() => {
    if (problem?.kind !== 'locked') return;
    const t = setInterval(() => void load(), 5000);
    return () => clearInterval(t);
  }, [problem?.kind, load]);

  const rowCount = getThemeRowCount(session?.frameTemplateId ?? 'torn_paper_bw');
  const left = useMemo(() => columnUrls(session?.frames ?? [], 'LEFT', rowCount), [session?.frames, rowCount]);
  const serverRight = useMemo(() => columnUrls(session?.frames ?? [], 'RIGHT', rowCount), [session?.frames, rowCount]);
  const mine = Array.from({ length: rowCount }, (_, i) => local[i] ?? serverRight[i] ?? null);
  const leftImgs = useImages(left);
  const customFrameImg = useSingleImage(session?.dynamicTemplate?.overlayImageUrl ?? session?.customFrameUrl);

  const onShoot = async (row: number, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    setLocal((l) => ({ ...l, [row]: url }));
    setPending((p) => ({ ...p, [row]: true }));
    try {
      const presign = await api<Presigned>(`/api/b/${slug}/frames/presign`, {
        method: 'POST',
        json: { rowIndex: row + 1, contentType: 'image/jpeg' },
      });
      await putToStorage(presign, blob);
      await api(`/api/b/${slug}/frames`, { method: 'POST', json: { rowIndex: row + 1, key: presign.key } });
    } catch (e) {
      setLocal((l) => {
        const n = { ...l };
        delete n[row];
        return n;
      });
      throw e;
    } finally {
      setPending((p) => ({ ...p, [row]: false }));
    }
  };

  const start = async () => {
    setStarting(true);
    try {
      await api(`/api/b/${slug}/start`, { method: 'POST' });
      await load();
    } finally {
      setStarting(false);
    }
  };

  if (problem) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <p className="text-5xl">{problem.kind === 'locked' ? '🔒' : problem.kind === 'deleted' ? '🗑️' : '🫥'}</p>
        <h1 className="mt-5 font-display text-4xl">
          {problem.kind === 'locked'
            ? 'Invite Locked Until Person 1 Finishes 4 Shots'
            : problem.kind === 'deleted'
              ? 'Strip deleted'
              : problem.kind === 'expired'
                ? 'Booth expired'
                : problem.kind === 'missing'
                  ? 'Booth not found'
                  : 'Hmm.'}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink/70">
          {problem.kind === 'locked'
            ? 'Your friend is still capturing their 4 left-column shots. This page checks automatically and unlocks the moment they lock their column.'
            : problem.message}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {problem.kind !== 'locked' && (
            <Link href="/booth" className="pill-btn">
              Start a new booth
            </Link>
          )}
          <Link href="/" className="ghost-btn">
            Back home
          </Link>
        </div>
      </div>
    );
  }
  if (!session)
    return <p className="py-32 text-center font-mono text-xs uppercase tracking-widest text-ink/50">Validating invite…</p>;

  const theme = getTheme(session.frameTemplateId);
  const manifest = getLayoutManifest(session.frameTemplateId);
  const filter = session.filterPreset as FilterId;
  const customFrameMode = session.customTexts.customFrameMode ?? 'cutout';
  const rangeLabel = rowCount === 1 ? 'R1' : `R1–R${rowCount}`;

  if (session.status === 'COMPLETED') {
    return (
      <ExportStudio
        slug={slug}
        session={session}
        onDeleted={() => setProblem({ kind: 'deleted', message: 'Everything has been removed permanently.' })}
      />
    );
  }

  if (session.status === 'READY_TO_SHARE') {
    return (
      <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-10 sm:py-16 md:grid-cols-[minmax(0,320px)_1fr] md:gap-12 md:px-10">
        <div className="order-2 rounded-3xl border border-hairline bg-white p-4 shadow-card sm:p-5 md:order-1">
          <div className={`mx-auto ${manifest.orientation === 'landscape' ? 'max-w-[340px]' : 'max-w-[210px] sm:max-w-[260px]'}`}>
            <StripCanvas
              className="overflow-hidden rounded-[4px] shadow-soft"
              scale={manifest.orientation === 'landscape' ? 0.22 : 0.25}
              state={{
                themeId: session.frameTemplateId,
                filter,
                left: leftImgs,
                right: Array.from({ length: rowCount }, () => null),
                header: session.customTexts.header ?? theme.defaults.header,
                footer: session.customTexts.footer ?? theme.defaults.footer,
                fontFamily: session.customTexts.fontFamily,
                fontSize: session.customTexts.fontSize,
                textColor: session.customTexts.textColor,
                align: session.customTexts.align,
                customFrameImage: customFrameImg,
                customFrameMode,
                frameBgColor: session.frameBgColor,
                showDateStamp: session.showDateStamp,
                date: new Date(),
                showSlotLabels: true,
              }}
            />
          </div>
        </div>
        <div className="order-1 md:order-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Invite verified · Person 2
          </div>
          <p className="eyebrow mt-4">locked style: {theme.name} · {manifest.sizeLabel}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl md:text-5xl">HI Frenny! Your friend shot the left side</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/70">
            You&apos;ll see their {rowCount === 1 ? 'locked pose' : `${rowCount} locked poses`} right next to your live camera. Capture or retake your {rangeLabel} shot{rowCount === 1 ? '' : 's'} — an optional mirrored pose guide is available anytime.
          </p>
          <button type="button" className="pill-btn mt-7 w-full px-9 py-4 sm:w-auto" onClick={start} disabled={starting}>
            {starting ? 'Starting…' : 'Start my side →'}
          </button>
        </div>
      </div>
    );
  }

  // P2_IN_PROGRESS — Person 2 only views L1–Lr and captures/retakes R1–Rr
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-5 sm:py-10 md:px-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
        <div>
          <p className="eyebrow">person 2 · locked style: {theme.name}</p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold sm:mt-2 sm:text-4xl md:text-5xl">Match the pose{rowCount === 1 ? '' : 's'}</h1>
        </div>
        <span className="rounded-full border border-hairline bg-white px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink/60">
          Frame locked by Person 1
        </span>
      </div>
      <ColumnShooter
        side="RIGHT"
        themeId={session.frameTemplateId}
        frameBgColor={session.frameBgColor}
        customFrameImage={customFrameImg}
        customFrameMode={customFrameMode}
        filter={filter}
        mine={mine}
        other={left}
        pending={Array.from({ length: rowCount }, (_, i) => !!pending[i])}
        onShoot={onShoot}
        onFinish={async () => {
          await api(`/api/b/${slug}/complete`, { method: 'POST' });
          await load();
        }}
        finishLabel="Finish strip & open Export Studio"
        finishHint={`Happy with your ${rowCount === 1 ? 'shot' : `all ${rowCount} shots`}? Finishing unlocks PNG / JPG / MP4 export using Person 1's locked frame & song.`}
        otherTitle="Partner · Left side"
        poseGuide
      />
    </div>
  );
}
