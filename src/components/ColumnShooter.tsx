'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type CustomFrameMode, type FilterId } from '@/lib/ids';
import { FRAME_MANIFEST, type Side } from '@/lib/frames/geometry';
import { renderSlotOverlaySlice, type PhotoSource } from '@/lib/frames/render';
import { captureFromFile, captureFromVideo } from '@/lib/client/media';

interface Props {
  side: Side;
  themeId: string;
  customFrameImage?: PhotoSource | null;
  customFrameMode?: CustomFrameMode;
  filter: FilterId;
  /** my column (object URLs / signed URLs) */
  mine: (string | null)[];
  /** the other person's column — pose guide source for Person 2, dark blocks for Person 1 */
  other: (string | null)[];
  pending: boolean[];
  /** called with the captured JPEG; upload + persistence is the parent's job */
  onShoot: (row: number, blob: Blob) => Promise<void>;
  onFinish: () => Promise<void>;
  finishLabel: string;
  finishHint: string;
  otherTitle: string;
  poseGuide?: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Layer 2 (z-20, pointer-events-none): exact 1200×3200 coordinate-mapped cutout slice for the active slot. */
function SlotFrameOverlay({
  themeId,
  side,
  row,
  customFrameImage,
  customFrameMode = 'cutout',
}: {
  themeId: string;
  side: Side;
  row: number;
  customFrameImage?: PhotoSource | null;
  customFrameMode?: CustomFrameMode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    renderSlotOverlaySlice(ref.current, themeId, side, row, customFrameImage, customFrameMode);
  }, [themeId, side, row, customFrameImage, customFrameMode]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
}

export function ColumnShooter({
  side,
  themeId,
  customFrameImage,
  customFrameMode = 'cutout',
  filter,
  mine,
  other,
  pending,
  onShoot,
  onFinish,
  finishLabel,
  finishHint,
  otherTitle,
  poseGuide,
}: Props) {
  const prefix = side === 'LEFT' ? 'L' : 'R';
  const otherPrefix = side === 'LEFT' ? 'R' : 'L';
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoEl = useRef<HTMLVideoElement | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(() => {
    const i = mine.findIndex((u) => !u);
    return i === -1 ? null : i;
  });
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);
  const [timer, setTimer] = useState(3);
  // Layer 0 mirror toggle (applies ONLY to live video + captured canvas draw, never text/borders)
  const [mirrorCam, setMirrorCam] = useState(true);
  // Layer 1 Pose-Matching Ghost Guide — STRICTLY OFF by default
  const [poseGuideEnabled, setPoseGuideEnabled] = useState(false);
  const [guideOpacity, setGuideOpacity] = useState(35);
  const [guideBlend, setGuideBlend] = useState<'screen' | 'normal'>('screen');
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const startCamera = useCallback(async () => {
    setCamError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera needs HTTPS (or localhost) and a supported browser. You can still upload photos.');
      return;
    }
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = s;
      setStream(s);
    } catch (e: any) {
      setCamError(
        e?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow it in your browser, or upload photos instead.'
          : 'No camera found. You can upload photos instead.',
      );
    }
  }, []);

  useEffect(() => {
    void startCamera();
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, [startCamera]);

  const attachVideo = useCallback(
    (el: HTMLVideoElement | null) => {
      videoEl.current = el;
      if (el && stream && el.srcObject !== stream) {
        el.srcObject = stream;
        el.play().catch(() => {});
      }
    },
    [stream],
  );

  const nextAfter = (row: number) => {
    const filled = mine.map((u, i) => i === row || !!u);
    for (let i = row + 1; i < 4; i++) if (!filled[i]) return i;
    const first = filled.findIndex((f) => !f);
    return first === -1 ? null : first;
  };

  const submit = async (row: number, blob: Blob) => {
    setActive(nextAfter(row));
    try {
      await onShoot(row, blob);
    } catch (e: any) {
      setError(e?.message ?? 'Upload failed — please retake this shot.');
      setActive(row);
    }
  };

  const shoot = async () => {
    if (active === null || count !== null || !videoEl.current) return;
    setError(null);
    const row = active;
    for (let n = timer; n > 0; n--) {
      setCount(n);
      await sleep(1000);
    }
    setCount(null);
    setFlash((f) => f + 1);
    try {
      await submit(row, await captureFromVideo(videoEl.current!, mirrorCam));
    } catch (e: any) {
      setError(e?.message ?? 'Capture failed');
    }
  };

  const onFile = async (file?: File | null) => {
    if (!file || active === null) return;
    setError(null);
    try {
      await submit(active, await captureFromFile(file));
    } catch {
      setError('That file could not be read as an image.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const allDone = mine.every(Boolean) && !pending.some(Boolean);
  // Always capture & preview camera in full natural color during shooting (filters are applied in the final strip studio)
  const filterCss = 'none';
  // Never render the ghost guide unless explicitly toggled ON
  const guideUrl = poseGuide && poseGuideEnabled && active !== null ? other[active] : null;
  const shotCount = mine.filter(Boolean).length;

  const finish = async () => {
    setFinishing(true);
    try {
      await onFinish();
    } catch (e: any) {
      setError(e?.message ?? 'Something went wrong');
      setFinishing(false);
    }
  };

  const slotStyle = { aspectRatio: `${FRAME_MANIFEST.slotW} / ${FRAME_MANIFEST.slotH}` };

  const dark = (label: string, onClick?: () => void) => (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="grid h-full w-full place-items-center bg-ink font-mono text-sm tracking-widest text-white/35 transition enabled:hover:bg-ink/85 enabled:hover:text-white/75 disabled:cursor-default"
    >
      {label}
    </button>
  );

  const mineCell = (r: number) => {
    const isActive = active === r;
    return (
      <div className="relative isolate overflow-hidden rounded-xl bg-ink" style={slotStyle}>
        {isActive ? (
          <>
            {/* LAYER 0 (z-0): Live video feed — mirror applies ONLY here & to captureFromVideo */}
            {stream ? (
              <video
                ref={attachVideo}
                playsInline
                muted
                autoPlay
                className="relative z-0 h-full w-full object-cover"
                style={{
                  filter: filterCss,
                  transform: mirrorCam ? 'scaleX(-1)' : 'none',
                }}
              />
            ) : (
              <div className="relative z-0 grid h-full place-items-center p-4 text-center text-xs text-white/60">
                {camError ?? 'Starting camera…'}
              </div>
            )}

            {/* LAYER 1 (z-10, pointer-events-none): Mirrored P1 Ghost Guide — ONLY rendered when poseGuideEnabled === true */}
            {guideUrl && guideOpacity > 0 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={guideUrl}
                alt=""
                aria-hidden="true"
                crossOrigin="anonymous"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full object-cover"
                style={{
                  opacity: guideOpacity / 100,
                  mixBlendMode: guideBlend,
                  transform: 'scaleX(-1)',
                  filter: filterCss,
                }}
              />
            )}

            {/* LAYER 2 (z-20, pointer-events-none): Active Row Frame Cutout Overlay (interior always transparent) */}
            <SlotFrameOverlay
              themeId={themeId}
              side={side}
              row={r}
              customFrameImage={customFrameImage}
              customFrameMode={customFrameMode}
            />

            {/* LAYER 3 (z-30): Interactive HUD, Countdown & Flash */}
            {count !== null && (
              <div
                key={count}
                className="count-pop pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/25 font-sans text-8xl font-extrabold text-white"
              >
                {count}
              </div>
            )}
            {flash > 0 && <div key={flash} className="flash pointer-events-none absolute inset-0 z-30 bg-white" />}
            <span className="pointer-events-none absolute left-2 top-2 z-30 rounded-full bg-pop px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white shadow">
              {prefix}
              {r + 1} · LIVE
            </span>
            <div className="absolute bottom-2 left-2 right-2 z-30 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => setMirrorCam((m) => !m)}
                title="Toggle camera mirror"
                className="rounded-full bg-black/65 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur transition hover:bg-black"
              >
                {mirrorCam ? '⇄ Mirror ON' : '⇄ Mirror OFF'}
              </button>
              {poseGuide && other[r] && (
                <button
                  type="button"
                  onClick={() => setPoseGuideEnabled((g) => !g)}
                  title="Toggle optional pose-matching ghost guide"
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] backdrop-blur transition ${
                    poseGuideEnabled ? 'bg-pop text-white' : 'bg-black/65 text-white/85 hover:bg-black'
                  }`}
                >
                  {poseGuideEnabled ? 'Guide ON' : 'Guide OFF'}
                </button>
              )}
            </div>
          </>
        ) : mine[r] ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mine[r]!}
              alt={`Captured photo for slot ${prefix}${r + 1}`}
              crossOrigin="anonymous"
              className="relative z-0 h-full w-full object-cover"
              style={{ filter: filterCss }}
            />
            <SlotFrameOverlay
              themeId={themeId}
              side={side}
              row={r}
              customFrameImage={customFrameImage}
              customFrameMode={customFrameMode}
            />
            <span className="pointer-events-none absolute left-2 top-2 z-30 rounded-full bg-black/65 px-2 py-0.5 font-mono text-[10px] text-white">
              {prefix}
              {r + 1}
            </span>
            {pending[r] ? (
              <div className="absolute inset-0 z-30 grid place-items-center bg-black/45 text-xs font-semibold text-white">
                Saving…
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActive(r)}
                disabled={count !== null}
                className="absolute bottom-2 right-2 z-30 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink shadow transition hover:bg-ink hover:text-white"
              >
                Retake
              </button>
            )}
          </>
        ) : (
          dark(`${prefix}${r + 1}`, count === null ? () => setActive(r) : undefined)
        )}
      </div>
    );
  };

  const otherCell = (r: number) => (
    <div className="relative isolate overflow-hidden rounded-xl bg-ink" style={slotStyle}>
      {other[r] ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={other[r]!}
            alt={`Partner pose reference for slot ${otherPrefix}${r + 1}`}
            crossOrigin="anonymous"
            className="relative z-0 h-full w-full object-cover"
            style={{ filter: filterCss }}
          />
          <SlotFrameOverlay
            themeId={themeId}
            side={side === 'LEFT' ? 'RIGHT' : 'LEFT'}
            row={r}
            customFrameImage={customFrameImage}
            customFrameMode={customFrameMode}
          />
          <span className="pointer-events-none absolute left-2 top-2 z-30 rounded-full bg-black/65 px-2 py-0.5 font-mono text-[10px] text-white">
            {otherPrefix}
            {r + 1}
          </span>
        </>
      ) : (
        dark(`${otherPrefix}${r + 1}`)
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,560px)_1fr]">
      <div>
        <div className="mb-2 grid grid-cols-2 gap-2 px-1.5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-ink/60">
          <span>{side === 'LEFT' ? 'You · Left column' : otherTitle}</span>
          <span>{side === 'LEFT' ? otherTitle : 'You · Right column'}</span>
        </div>
        <div className="space-y-2 rounded-[24px] border border-hairline bg-white p-2.5 shadow-soft">
          {[0, 1, 2, 3].map((r) => (
            <div
              key={r}
              className={`grid grid-cols-2 gap-2 rounded-2xl p-1.5 transition ${
                active === r ? 'bg-pop/12 ring-2 ring-pop' : ''
              }`}
            >
              {side === 'LEFT' ? (
                <>
                  {mineCell(r)}
                  {otherCell(r)}
                </>
              ) : (
                <>
                  {otherCell(r)}
                  {mineCell(r)}
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <div className="panel">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">{shotCount}/4 shots</p>
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink/45">
              Slot locked {FRAME_MANIFEST.slotW}×{FRAME_MANIFEST.slotH}
            </span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-semibold">
            {active === null
              ? allDone
                ? 'All four look great'
                : 'Saving your shots…'
              : `Row ${active + 1}: ${prefix}${active + 1}`}
          </h2>
          {poseGuide && active !== null && other[active] && (
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Match your friend&apos;s pose in row {active + 1}. Need help lining up hands or half-hearts? Toggle the optional mirrored pose guide below.
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className="pill-btn" onClick={shoot} disabled={active === null || !stream || count !== null}>
              {count !== null
                ? `Get ready… ${count}`
                : active !== null && mine[active]
                  ? `Retake ${prefix}${active + 1}`
                  : active !== null
                    ? `Shoot ${prefix}${active + 1}`
                    : 'Shoot'}
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => fileRef.current?.click()}
              disabled={active === null || count !== null}
            >
              Upload photo
            </button>
            {active !== null && mine[active] && count === null && (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  const i = mine.findIndex((u) => !u);
                  setActive(i === -1 ? null : i);
                }}
              >
                Keep current
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>

          <div className="mt-5 space-y-4 border-t border-hairline pt-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-ink/55">Timer</span>
              {[3, 5, 10].map((s) => (
                <button key={s} type="button" className="chip" data-on={timer === s} onClick={() => setTimer(s)}>
                  {s}s
                </button>
              ))}
              <label className="ml-auto flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={mirrorCam}
                  onChange={(e) => setMirrorCam(e.target.checked)}
                  className="h-4 w-4 accent-ink"
                />
                Mirror camera
              </label>
            </div>

            {poseGuide && (
              <div className="space-y-3 rounded-2xl border border-hairline bg-cream/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={poseGuideEnabled}
                      onChange={(e) => setPoseGuideEnabled(e.target.checked)}
                      className="h-4 w-4 accent-pop"
                    />
                    Pose-Matching Ghost Guide
                    <span className="rounded-full bg-blush px-2 py-0.5 font-mono text-[9px] uppercase text-ink/60">
                      {poseGuideEnabled ? 'ON' : 'OFF'}
                    </span>
                  </label>
                  <div className={`flex gap-1 transition ${poseGuideEnabled ? 'opacity-100' : 'pointer-events-none opacity-40'}`}>
                    {(['screen', 'normal'] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        disabled={!poseGuideEnabled}
                        className="rounded-full border border-hairline px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition disabled:cursor-not-allowed"
                        style={{
                          background: guideBlend === b && poseGuideEnabled ? '#1A1A1A' : '#FFFFFF',
                          color: guideBlend === b && poseGuideEnabled ? '#FFFFFF' : '#1A1A1A',
                        }}
                        onClick={() => setGuideBlend(b)}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
                <label className={`block transition ${poseGuideEnabled ? 'opacity-100' : 'opacity-40'}`}>
                  <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-ink/60">
                    <span>Ghost opacity (mirrored)</span>
                    <span>{poseGuideEnabled ? `${guideOpacity}%` : 'Disabled'}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={1}
                    disabled={!poseGuideEnabled}
                    value={guideOpacity}
                    onChange={(e) => setGuideOpacity(Number(e.target.value))}
                    className="w-full accent-pop disabled:cursor-not-allowed"
                  />
                </label>
              </div>
            )}
          </div>

          {camError && stream === null && (
            <p className="mt-4 rounded-2xl bg-pop/10 p-3 text-xs text-ink/80">
              {camError}{' '}
              <button type="button" className="font-semibold underline" onClick={startCamera}>
                Retry camera
              </button>
            </p>
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-pop/10 p-3 text-xs text-pop">
              {error}
            </p>
          )}
        </div>

        <div className="panel">
          <p className="text-sm text-ink/70">{finishHint}</p>
          <button type="button" className="pill-btn mt-4 w-full" disabled={!allDone || finishing} onClick={finish}>
            {finishing ? 'Working…' : finishLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
