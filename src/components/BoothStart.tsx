'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getLayoutManifest } from '@/lib/frames/geometry';
import { CLASSIC_THEME_LIST, STUDIO_LAYOUT_LIST, getTheme } from '@/lib/frames/themes';
import { MAX_CUSTOM_FRAME_BYTES, getThemeRowCount, type DynamicFrameTemplate } from '@/lib/ids';
import { api, lastHostId, putToStorage, saveHost, type Presigned } from '@/lib/client/api';
import { compressCustomFrame } from '@/lib/client/media';
import { useSingleImage } from '@/lib/client/useImages';
import { SampleStrip } from './StripCanvas';

function DynamicBoothOption({
  tpl,
  selected,
  onSelect,
}: {
  tpl: DynamicFrameTemplate;
  selected: boolean;
  onSelect: () => void;
}) {
  const overlayImg = useSingleImage(tpl.overlayImageUrl);
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`block h-full w-full rounded-3xl border p-3 text-left transition ${
          selected ? 'border-ink bg-ink text-white shadow-soft' : 'border-hairline bg-white hover:border-ink/40'
        }`}
      >
        <div className="overflow-hidden rounded-[4px]">
          <SampleStrip
            themeId={tpl.slug}
            scale={0.18}
            overrides={{
              filter: tpl.defaultFilterPreset,
              frameBgColor: tpl.defaultBgColor,
              customFrameImage: overlayImg,
              fontFamily: tpl.defaultFontFamily,
              fontSize: tpl.defaultFontSize,
              textColor: tpl.defaultTextColor,
              align: tpl.defaultAlign,
            }}
          />
        </div>
        <p className="mt-3 truncate text-xs font-semibold">{tpl.name}</p>
        <p className={`mt-0.5 line-clamp-2 text-[11px] leading-snug ${selected ? 'text-white/65' : 'text-ink/55'}`}>
          {tpl.description || 'Studio pre-templated PNG frame.'}
        </p>
      </button>
    </li>
  );
}

export function BoothStart({
  initialFrame,
  dynamicTemplates = [],
}: {
  initialFrame: string;
  dynamicTemplates?: DynamicFrameTemplate[];
}) {
  const router = useRouter();
  const [frame, setFrame] = useState(initialFrame);
  const [bgColor, setBgColor] = useState(() => {
    const match = dynamicTemplates.find((t) => t.slug === initialFrame);
    if (match) return match.defaultBgColor;
    return getTheme(initialFrame).defaultBgColor ?? '#111111';
  });
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resume, setResume] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => setResume(lastHostId()), []);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const customImg = useSingleImage(previewUrl);
  const selectedTheme = getTheme(frame);
  const selectedDyn = dynamicTemplates.find((t) => t.slug === frame);
  const selectedName = selectedDyn?.name ?? selectedTheme.name;
  const selectedRows = getThemeRowCount(frame);

  const selectFrame = (id: string, nextBg?: string) => {
    setFrame(id);
    if (nextBg) setBgColor(nextBg);
    else setBgColor(getTheme(id).defaultBgColor ?? '#111111');
    if (id === 'custom_upload') {
      setTimeout(() => uploadBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    }
  };

  const onFile = (file?: File | null) => {
    if (!file) return;
    setError(null);
    if (!['image/png', 'image/webp'].includes(file.type)) {
      setError('Custom frame must be a transparent PNG or WebP.');
      return;
    }
    if (file.size > MAX_CUSTOM_FRAME_BYTES) {
      setError('Custom frame must be 8 MB or smaller.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setCustomFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFrame('custom_upload');
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ sessionId: string; p1Token: string }>('/api/sessions', {
        method: 'POST',
        json: {
          frameTemplateId: frame,
          frameBgColor: selectedDyn ? selectedDyn.defaultBgColor : bgColor,
        },
      });
      saveHost({ id: r.sessionId, token: r.p1Token });
      if (frame === 'custom_upload' && customFile) {
        const compressed = await compressCustomFrame(customFile);
        const presign = await api<Presigned>(`/api/sessions/${r.sessionId}/custom-frame/presign`, {
          method: 'POST',
          token: r.p1Token,
          json: { contentType: compressed.contentType },
        });
        await putToStorage(presign, compressed.blob);
        await api(`/api/sessions/${r.sessionId}`, {
          method: 'PATCH',
          token: r.p1Token,
          json: { customFrameKey: presign.key, frameTemplateId: 'custom_upload', frameBgColor: bgColor },
        });
      }
      router.push(`/booth/${r.sessionId}`);
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 pt-8 sm:pt-12 md:px-10 md:pb-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">step 0 · you are person 1 (host)</p>
          <h1 className="mt-2 font-display text-4xl font-semibold sm:text-5xl md:text-6xl">Pick a frame or layout</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65">
            Choose a classic 2×4 theme or one of the new 6×2 &amp; 4R print layouts. You&apos;ll shoot your side first, then send your friend a link to match your poses.
          </p>
        </div>
        {resume && (
          <Link href={`/booth/${resume}`} className="ghost-btn shrink-0">
            Resume last booth
          </Link>
        )}
      </div>

      {/* Section 1: Existing classic 2×4 themes */}
      <div className="mt-9">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/65">
            Classic Dual Strips · 4 Poses
          </h2>
          <span className="font-mono text-[10px] text-ink/45">1200 × 3200</span>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {CLASSIC_THEME_LIST.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => selectFrame(t.id)}
                aria-pressed={frame === t.id}
                className={`block h-full w-full rounded-3xl border p-2.5 text-left transition sm:p-3 ${
                  frame === t.id
                    ? 'border-ink bg-ink text-white shadow-soft ring-2 ring-ink/15'
                    : 'border-hairline bg-white hover:border-ink/40'
                }`}
              >
                <div className="overflow-hidden rounded-[4px]">
                  <SampleStrip
                    themeId={t.id}
                    scale={0.18}
                    overrides={
                      t.id === 'custom_upload' ? { frameBgColor: bgColor, customFrameImage: customImg } : undefined
                    }
                  />
                </div>
                <p className="mt-2.5 text-xs font-semibold">{t.name}</p>
                <p className={`mt-0.5 line-clamp-2 text-[11px] leading-snug ${frame === t.id ? 'text-white/65' : 'text-ink/55'}`}>
                  {t.tagline}
                </p>
              </button>
            </li>
          ))}
          {dynamicTemplates.map((tpl) => (
            <DynamicBoothOption
              key={tpl.id}
              tpl={tpl}
              selected={frame === tpl.slug}
              onSelect={() => selectFrame(tpl.slug, tpl.defaultBgColor)}
            />
          ))}
        </ul>
      </div>

      {/* Section 2: New Studio Print Layouts (A, B, C, D, F, J, L×2) */}
      <div className="mt-11">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/65">
            Studio Print Layouts · A, B, C, D, F, J &amp; L (2 Frames)
          </h2>
          <span className="font-mono text-[10px] text-ink/45">6×2 Strip &amp; 6×4 (4R)</span>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {STUDIO_LAYOUT_LIST.map((t) => {
            const m = getLayoutManifest(t.id);
            const isLandscape = m.orientation === 'landscape';
            const selected = frame === t.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => selectFrame(t.id)}
                  aria-pressed={selected}
                  className={`flex h-full w-full flex-col rounded-3xl border p-2.5 text-left transition sm:p-3 ${
                    selected
                      ? 'border-ink bg-ink text-white shadow-soft ring-2 ring-ink/15'
                      : 'border-hairline bg-white hover:border-ink/40'
                  }`}
                >
                  <div
                    className={`grid flex-1 place-items-center rounded-2xl p-2.5 ${
                      selected ? 'bg-white/10' : 'bg-cream/80'
                    }`}
                  >
                    <div className={`${isLandscape ? 'w-full' : 'w-[68%]'} overflow-hidden rounded-[3px] shadow-card`}>
                      <SampleStrip themeId={t.id} scale={isLandscape ? 0.16 : 0.18} />
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-1.5">
                    <p className="text-xs font-semibold">{t.name}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                        selected ? 'bg-white/15 text-white' : 'bg-blush text-ink/70'
                      }`}
                    >
                      {m.rows} {m.rows === 1 ? 'pose' : 'poses'}
                    </span>
                  </div>
                  <p className={`mt-0.5 font-mono text-[10px] ${selected ? 'text-white/60' : 'text-ink/45'}`}>
                    {m.sizeLabel}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {frame === 'custom_upload' && (
        <div ref={uploadBoxRef} className="panel mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Upload your transparent PNG / WebP overlay</p>
            <p className="mt-0.5 text-xs text-ink/60">1200 × 3200 px recommended · max 8 MB · synced automatically to Person 2</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-ink/70">
              Fill color
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-8 cursor-pointer rounded-full border border-hairline" />
            </label>
            <button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}>
              {customFile ? `✓ ${customFile.name.slice(0, 20)}` : 'Choose PNG / WebP'}
            </button>
            <input ref={fileRef} type="file" accept="image/png,image/webp" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
        </div>
      )}

      {/* Desktop inline CTA */}
      <div className="mt-10 hidden flex-wrap items-center gap-4 md:flex">
        <button type="button" className="pill-btn px-9 py-4" onClick={start} disabled={busy}>
          {busy ? 'Creating booth…' : `Begin shooting (${selectedName} · ${selectedRows} ${selectedRows === 1 ? 'pose' : 'poses'}) →`}
        </button>
        {error && (
          <p role="alert" className="text-sm text-pop">
            {error}
          </p>
        )}
      </div>
      <p className="mt-6 max-w-xl text-xs text-ink/50">
        Camera access is requested in the next step (file upload fallback is always available). Raw captures auto-delete after 48 hours.
      </p>

      {/* Mobile sticky thumb-reachable action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-cream/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        {error && (
          <p role="alert" className="mb-2 text-center text-xs text-pop">
            {error}
          </p>
        )}
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">{selectedName}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink/55">
              {selectedRows} {selectedRows === 1 ? 'pose' : 'poses'} each
            </p>
          </div>
          <button type="button" className="pill-btn shrink-0 px-6 py-3.5" onClick={start} disabled={busy}>
            {busy ? 'Starting…' : 'Begin shooting →'}
          </button>
        </div>
      </div>
    </div>
  );
}
