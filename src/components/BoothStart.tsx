'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { THEME_LIST } from '@/lib/frames/themes';
import { MAX_CUSTOM_FRAME_BYTES, type DynamicFrameTemplate } from '@/lib/ids';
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
    return match?.defaultBgColor ?? '#111111';
  });
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resume, setResume] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setResume(lastHostId()), []);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const customImg = useSingleImage(previewUrl);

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
      const selectedDyn = dynamicTemplates.find((t) => t.slug === frame);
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
    <div className="mx-auto max-w-6xl px-5 py-14 md:px-10">
      <p className="eyebrow">step 0 · you are person 1 (host)</p>
      <h1 className="mt-3 font-display text-5xl font-semibold md:text-6xl">Pick or upload a frame</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65">
        You&apos;ll shoot the <strong>left column</strong> (L1–L4). Once all four are confirmed, you get a private link and instant email invite so your friend can match your poses on the right.
      </p>

      <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {THEME_LIST.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => setFrame(t.id)}
              aria-pressed={frame === t.id}
              className={`block h-full w-full rounded-3xl border p-3 text-left transition ${
                frame === t.id
                  ? 'border-ink bg-ink text-white shadow-soft'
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
              <p className="mt-3 text-xs font-semibold">{t.name}</p>
              <p className={`mt-0.5 text-[11px] leading-snug ${frame === t.id ? 'text-white/65' : 'text-ink/55'}`}>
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
            onSelect={() => {
              setFrame(tpl.slug);
              setBgColor(tpl.defaultBgColor);
            }}
          />
        ))}
      </ul>

      {frame === 'custom_upload' && (
        <div className="panel mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Upload your transparent PNG / WebP overlay</p>
            <p className="mt-0.5 text-xs text-ink/60">1200 × 3200 px recommended · max 8 MB · synced automatically to Person 2</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-ink/70">
              Fill color
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-7 w-7 cursor-pointer rounded-full border border-hairline" />
            </label>
            <button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}>
              {customFile ? `✓ ${customFile.name.slice(0, 20)}` : 'Choose PNG / WebP'}
            </button>
            <input ref={fileRef} type="file" accept="image/png,image/webp" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <button type="button" className="pill-btn px-9 py-4" onClick={start} disabled={busy}>
          {busy ? 'Creating booth…' : 'Begin shooting →'}
        </button>
        {resume && (
          <Link href={`/booth/${resume}`} className="ghost-btn">
            Resume my last booth
          </Link>
        )}
        {error && (
          <p role="alert" className="text-sm text-pop">
            {error}
          </p>
        )}
      </div>
      <p className="mt-6 max-w-xl text-xs text-ink/50">
        Camera access is requested in the next step (file upload fallback is always available). Raw captures auto-delete after 48 hours.
      </p>
    </div>
  );
}
