'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type CustomFrameMode, type FilterId } from '@/lib/ids';
import { getLayoutManifest, type Side } from '@/lib/frames/geometry';
import { renderSlotOverlaySlice, type PhotoSource } from '@/lib/frames/render';
import { captureFromFile, captureFromVideo } from '@/lib/client/media';

interface Props {
  side: Side;
  themeId: string;
  frameBgColor?: string;
  customFrameImage?: PhotoSource | null;
  customFrameMode?: CustomFrameMode;
  filter: FilterId;
  /** my column (object URLs / signed URLs), length = manifest.rows */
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
const TIMERS = [3, 5, 10] as const;

/** Layer 2 (z-20, pointer-events-none): exact coordinate-mapped cutout slice for the active slot. */
function SlotFrameOverlay({
  themeId,
  side,
  row,
  customFrameImage,
  customFrameMode = 'cutout',
  frameBgColor,
}: {
  themeId: string;
  side: Side;
  row: number;
  customFrameImage?: PhotoSource | null;
  customFrameMode?: CustomFrameMode;
  frameBgColor?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    renderSlotOverlaySlice(ref.current, themeId, side, row, customFrameImage, customFrameMode, frameBgColor);
  }, [themeId, side, row, customFrameImage, customFrameMode, frameBgColor]);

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
  frameBgColor,
  customFrameImage,
  customFrameMode = 'cutout',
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
  const manifest = getLayoutManifest(themeId);
  const rowCount = manifest.rows;
  const rows = Array.from({ length: rowCount }, (_, i) => i);
  const prefix = side === 'LEFT' ? 'L' : 'R';
  const otherPrefix = side === 'LEFT' ? 'R' : 'L';

  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoEl = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [hasMultiCam, setHasMultiCam] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(() => {
    const i = mine.slice(0, rowCount).findIndex((u) => !u);
    return i === -1 ? null : i;
  });
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);
  const [timer, setTimer] = useState<number>(3);
  // Layer 0 mirror toggle (applies ONLY to live video + captured canvas draw, never text/borders)
  const [mirrorCam, setMirrorCam] = useState(true);
  // Layer 1 Pose-Matching Ghost Guide — STRICTLY OFF by default
  const [poseGuideEnabled, setPoseGuideEnabled] = useState(false);
  const [guideOpacity, setGuideOpacity] = useState(35);
  const [guideBlend, setGuideBlend] = useState<'screen' | 'normal'>('screen');
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const startCamera = useCallback(async (mode: 'user' | 'environment') => {
    setCamError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera needs HTTPS (or localhost) and a supported browser. You can still upload photos.');
      return;
    }
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = s;
      setStream(s);
      navigator.mediaDevices
        .enumerateDevices?.()
        .then((list) => setHasMultiCam(list.filter((d) => d.kind === 'videoinput').length > 1))
        .catch(() => {});
    } catch (e: any) {
      setCamError(
        e?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow it in your browser, or upload photos instead.'
          : 'No camera found. You can upload photos instead.',
      );
    }
  }, []);

  useEffect(() => {
    void startCamera(facing);
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [startCamera, facing]);

  const flipCamera = () => {
    const next = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    setMirrorCam(next === 'user');
  };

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
    const filled = rows.map((i) => i === row || !!mine[i]);
    for (let i = row + 1; i < rowCount; i++) if (!filled[i]) return i;
    const first = filled.findIndex((f) => !f);
    return first === -1 ? null : first;
  };

  const selectSlot = (r: number) => {
    if (count !== null) return;
    setActive(r);
    setError(null);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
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
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const row = active;
    for (let n = timer; n > 0; n--) {
      setCount(n);
      await sleep(1000);
    }
    setCount(null);
    setFlash((f) => f + 1);
    try {
      await submit(row, await captureFromVideo(videoEl.current!, mirrorCam, manifest.slotAspect));
    } catch (e: any) {
      setError(e?.message ?? 'Capture failed');
    }
  };

  const onFile = async (file?: File | null) => {
    if (!file || active === null) return;
    setError(null);
    try {
      await submit(active, await captureFromFile(file, manifest.slotAspect));
    } catch {
      setError('That file could not be read as an image.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const cycleTimer = () => {
    const idx = TIMERS.indexOf(timer as (typeof TIMERS)[number]);
    setTimer(TIMERS[(idx + 1) % TIMERS.length]);
  };

  const visibleMine = mine.slice(0, rowCount);
  const visiblePending = pending.slice(0, rowCount);
  const allDone = visibleMine.every(Boolean) && !visiblePending.some(Boolean);
  // Always capture & preview camera in full natural color during shooting (filters are applied in the final strip studio)
  const filterCss = 'none';
  // Never render the ghost guide unless explicitly toggled ON
  const guideUrl = poseGuide && poseGuideEnabled && active !== null ? other[active] : null;
  const shotCount = visibleMine.filter(Boolean).length;

  const finish = async () => {
    setFinishing(true);
    try {
      await onFinish();
    } catch (e: any) {
      setError(e?.message ?? 'Something went wrong');
      setFinishing(false);
    }
  };

  const slotStyle = { aspectRatio: `${manifest.slotW} / ${manifest.slotH}` };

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
              <div className="relative z-0 grid h-full place-items-center p-4 text-center text-xs text-white/65">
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

            {/* LAYER 2 (z-20, pointer-events-none): Active Row Frame Cutout Overlay */}
            <SlotFrameOverlay
              themeId={themeId}
              side={side}
              row={r}
              customFrameImage={customFrameImage}
              customFrameMode={customFrameMode}
              frameBgColor={frameBgColor}
            />

            {/* LAYER 3 (z-30): Interactive HUD, Countdown & Flash */}
            {count !== null && (
              <div
                key={`count-${count}`}
                className="count-pop pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/25 font-sans text-7xl font-extrabold text-white sm:text-8xl"
              >
                {count}
              </div>
            )}
            {flash > 0 && <div key={`flash-${flash}`} className="flash pointer-events-none absolute inset-0 z-30 bg-white" />}
            <span className="pointer-events-none absolute left-2 top-2 z-30 rounded-full bg-pop px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white shadow">
              {prefix}
              {r + 1} · LIVE
            </span>
            {hasMultiCam && (
              <button
                type="button"
                onClick={flipCamera}
                aria-label="Switch camera"
                title="Switch front / back camera"
                className="absolute right-2 top-2 z-30 grid h-8 w-8 place-items-center rounded-full bg-black/65 text-xs text-white backdrop-blur transition hover:bg-black"
              >
                ↻
              </button>
            )}
            <div className="absolute bottom-2 left-2 right-2 z-30 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => setMirrorCam((m) => !m)}
                title="Toggle camera mirror"
                className="min-h-[30px] rounded-full bg-black/65 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur transition hover:bg-black"
              >
                {mirrorCam ? '⇄ Mirror' : '⇄ Raw'}
              </button>
              {poseGuide && other[r] && (
                <button
                  type="button"
                  onClick={() => setPoseGuideEnabled((g) => !g)}
                  title="Toggle optional pose-matching ghost guide"
                  className={`min-h-[30px] rounded-full px-2.5 py-1 font-mono text-[10px] backdrop-blur transition ${
                    poseGuideEnabled ? 'bg-pop text-white' : 'bg-black/65 text-white/90 hover:bg-black'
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
              frameBgColor={frameBgColor}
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
                onClick={() => selectSlot(r)}
                disabled={count !== null}
                className="absolute bottom-2 right-2 z-30 min-h-[32px] rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink shadow transition hover:bg-ink hover:text-white"
              >
                Retake
              </button>
            )}
          </>
        ) : (
          dark(`${prefix}${r + 1}`, count === null ? () => selectSlot(r) : undefined)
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
            frameBgColor={frameBgColor}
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

  // Determine which row stays prominently focused on mobile viewports (< lg)
  const focusedMobileRow = active ?? rowCount - 1;
  // On mobile, Person 1 only needs their own large live camera (partner slots are empty!); Person 2 needs side-by-side!
  const showSingleMobileFocus = side === 'LEFT';

  return (
    <div className="grid gap-6 pb-28 lg:grid-cols-[minmax(0,560px)_1fr] lg:gap-8 lg:pb-0">
      <div ref={stageRef} className="scroll-mt-20">
        {/* Mobile step progress pills (instant tap-to-jump / retake) */}
        <div className="mb-3 flex items-center justify-between gap-2 lg:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            {rows.map((r) => {
              const isAct = active === r;
              const isShot = !!mine[r];
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => selectSlot(r)}
                  disabled={count !== null}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-semibold transition ${
                    isAct
                      ? 'border-pop bg-pop text-white shadow-sm'
                      : isShot
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-hairline bg-white text-ink/65'
                  }`}
                >
                  <span>
                    {prefix}
                    {r + 1}
                  </span>
                  {isShot && !isAct && <span>✓</span>}
                </button>
              );
            })}
          </div>
          <span className="shrink-0 font-mono text-[11px] font-semibold text-ink/60">
            {shotCount}/{rowCount}
          </span>
        </div>

        <div className="mb-2 hidden grid-cols-2 gap-2 px-1.5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-ink/60 lg:grid">
          <span>{side === 'LEFT' ? 'You · Left column' : otherTitle}</span>
          <span>{side === 'LEFT' ? otherTitle : 'You · Right column'}</span>
        </div>

        {/* Column label for mobile Person 2 side-by-side pose matching */}
        {side === 'RIGHT' && (
          <div className="mb-1.5 grid grid-cols-2 gap-2 px-1 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-ink/55 lg:hidden">
            <span>Partner ({otherPrefix}{focusedMobileRow + 1})</span>
            <span>You ({prefix}{focusedMobileRow + 1})</span>
          </div>
        )}

        <div className="space-y-2 rounded-[24px] border border-hairline bg-white p-2 shadow-soft sm:p-2.5">
          {rows.map((r) => {
            const isFocusedMobile = r === focusedMobileRow;
            return (
              <div
                key={r}
                className={`rounded-2xl p-1.5 transition ${
                  active === r ? 'bg-pop/10 ring-2 ring-pop' : ''
                } ${
                  isFocusedMobile
                    ? showSingleMobileFocus
                      ? 'grid grid-cols-1 lg:grid-cols-2 lg:gap-2'
                      : 'grid grid-cols-2 gap-2'
                    : 'hidden lg:grid lg:grid-cols-2 lg:gap-2'
                }`}
              >
                {side === 'LEFT' ? (
                  <>
                    <div className={isFocusedMobile && showSingleMobileFocus ? 'mx-auto w-full max-w-[380px] lg:max-w-none' : ''}>
                      {mineCell(r)}
                    </div>
                    <div className={isFocusedMobile && showSingleMobileFocus ? 'hidden lg:block' : ''}>
                      {otherCell(r)}
                    </div>
                  </>
                ) : (
                  <>
                    {otherCell(r)}
                    {mineCell(r)}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile compact thumbnail gallery for quick review & retake of all shots */}
        {rowCount > 1 && (
          <div className="mt-4 lg:hidden">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/50">
              All {rowCount} shots · tap any to retake
            </p>
            <div className={`grid gap-2 ${rowCount === 2 ? 'grid-cols-2' : rowCount === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
              {rows.map((r) => {
                const isAct = active === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => selectSlot(r)}
                    disabled={count !== null}
                    className={`relative overflow-hidden rounded-xl border bg-ink text-left transition ${
                      isAct ? 'border-pop ring-2 ring-pop' : 'border-hairline'
                    }`}
                    style={slotStyle}
                    aria-label={`Select slot ${prefix}${r + 1}`}
                  >
                    {mine[r] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mine[r]!} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center font-mono text-[11px] text-white/40">
                        {prefix}
                        {r + 1}
                      </div>
                    )}
                    <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] text-white">
                      {prefix}
                      {r + 1}
                    </span>
                    {pending[r] && (
                      <span className="absolute inset-0 grid place-items-center bg-black/50 text-[10px] font-semibold text-white">
                        …
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mobile inline status / errors / Pose Guide drawer */}
        <div className="mt-4 space-y-3 lg:hidden">
          {camError && stream === null && (
            <p className="rounded-2xl bg-pop/10 p-3 text-xs text-ink/80">
              {camError}{' '}
              <button type="button" className="font-semibold underline" onClick={() => startCamera(facing)}>
                Retry camera
              </button>
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-2xl bg-pop/10 p-3 text-xs text-pop">
              {error}
            </p>
          )}

          {poseGuide && (
            <div className="rounded-2xl border border-hairline bg-white p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={poseGuideEnabled}
                    onChange={(e) => setPoseGuideEnabled(e.target.checked)}
                    className="h-4 w-4 accent-pop"
                  />
                  Pose Ghost Guide
                </label>
                <span className="rounded-full bg-blush px-2 py-0.5 font-mono text-[10px] uppercase text-ink/70">
                  {poseGuideEnabled ? `${guideOpacity}%` : 'OFF'}
                </span>
              </div>
              {poseGuideEnabled && (
                <div className="mt-3 space-y-2.5 border-t border-hairline pt-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-ink/60">Blend:</span>
                    {(['screen', 'normal'] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        className="rounded-full border border-hairline px-3 py-1 font-mono text-[10px] uppercase tracking-wider"
                        style={{
                          background: guideBlend === b ? '#1A1A1A' : '#FFFFFF',
                          color: guideBlend === b ? '#FFFFFF' : '#1A1A1A',
                        }}
                        onClick={() => setGuideBlend(b)}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={1}
                    value={guideOpacity}
                    onChange={(e) => setGuideOpacity(Number(e.target.value))}
                    className="w-full accent-pop"
                    aria-label="Ghost guide opacity"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Desktop sticky control panel */}
      <div className="hidden space-y-5 lg:block lg:sticky lg:top-24 lg:self-start">
        <div className="panel">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">
              {shotCount}/{rowCount} shot{rowCount === 1 ? '' : 's'}
            </p>
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink/45">
              Slot locked {manifest.slotW}×{manifest.slotH}
            </span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-semibold">
            {active === null
              ? allDone
                ? rowCount === 1
                  ? 'Shot looks great!'
                  : `All ${rowCount} look great`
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
                  const i = visibleMine.findIndex((u) => !u);
                  setActive(i === -1 ? null : i);
                }}
              >
                Keep current
              </button>
            )}
          </div>

          <div className="mt-5 space-y-4 border-t border-hairline pt-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-ink/55">Timer</span>
              {TIMERS.map((s) => (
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
              <button type="button" className="font-semibold underline" onClick={() => startCamera(facing)}>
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

      {/* Shared hidden file input */}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {/* Mobile sticky thumb shutter / finish bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-cream/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          {allDone && active === null ? (
            <button type="button" className="pop-btn min-h-[50px] w-full text-xs" disabled={finishing} onClick={finish}>
              {finishing ? 'Working…' : finishLabel}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={cycleTimer}
                aria-label={`Timer ${timer} seconds, tap to change`}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-hairline bg-white font-mono text-xs font-semibold text-ink shadow-sm active:scale-95"
              >
                {timer}s
              </button>
              <button
                type="button"
                onClick={shoot}
                disabled={active === null || !stream || count !== null}
                className="pop-btn min-h-[50px] flex-1 px-5 text-xs"
              >
                {count !== null
                  ? `Ready… ${count}`
                  : active !== null && mine[active]
                    ? `Retake ${prefix}${active + 1}`
                    : active !== null
                      ? `● Shoot ${prefix}${active + 1}`
                      : 'Saving…'}
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={active === null || count !== null}
                aria-label="Upload photo from device"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-hairline bg-white text-base text-ink shadow-sm active:scale-95 disabled:opacity-40"
              >
                ↑
              </button>
              {active !== null && mine[active] && count === null && (
                <button
                  type="button"
                  onClick={() => {
                    const i = visibleMine.findIndex((u) => !u);
                    setActive(i === -1 ? null : i);
                  }}
                  className="shrink-0 rounded-full border border-ink/25 bg-white px-3 py-3 font-mono text-[10px] font-semibold uppercase"
                >
                  Skip
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
