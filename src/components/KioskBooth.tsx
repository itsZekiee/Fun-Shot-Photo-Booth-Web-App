'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, putToStorage, type Presigned } from '@/lib/client/api';
import { captureFromFile, captureFromVideo, loadImage } from '@/lib/client/media';
import { useSingleImage } from '@/lib/client/useImages';
import { getLayoutManifest, type Side } from '@/lib/frames/geometry';
import { loadThemeFonts, renderStrip, type PhotoSource } from '@/lib/frames/render';
import { getTheme } from '@/lib/frames/themes';
import { FILTER_CSS, getThemeRowCount, type DynamicFrameTemplate } from '@/lib/ids';
import {
  getDirectPrinterCapabilities,
  printEscPosViaBluetooth,
  printEscPosViaWebUsb,
  type DirectPrinterCapabilities,
} from '@/lib/media/escpos';
import { drawQrToCanvas } from '@/lib/media/qrcode';
import { printThermalViaBrowser, rasterizeForThermal, type ThermalRasterResult } from '@/lib/media/thermal';
import type { PublicKioskConfig } from '@/lib/server/business';
import { SampleStrip } from './StripCanvas';

type Phase = 'attract' | 'capture' | 'processing' | 'result';

interface ShotSlot {
  side: Side;
  row: number;
  label: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function KioskBooth({ kiosk }: { kiosk: PublicKioskConfig }) {
  const [phase, setPhase] = useState<Phase>('attract');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(kiosk.defaultFrameTemplateId);
  const [error, setError] = useState<string | null>(null);

  // Active session info
  const sessionRef = useRef<{ sessionId: string; p1Token: string; shareSlug: string } | null>(null);
  const [shareSlug, setShareSlug] = useState<string | null>(null);

  // Camera & capture state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [mirrorCam, setMirrorCam] = useState(true);
  const [shotIdx, setShotIdx] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Captured blobs & object URLs (revoked cleanly on reset)
  const blobUrlsRef = useRef<string[]>([]);
  const capturedMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [capturedPreviews, setCapturedPreviews] = useState<Record<string, string>>({});

  // Result canvases & preview
  const [viewMode, setViewMode] = useState<'thermal' | 'color'>('thermal');
  const [colorDataUrl, setColorDataUrl] = useState<string | null>(null);
  const [thermalResult, setThermalResult] = useState<ThermalRasterResult | null>(null);
  const [colorPrintResult, setColorPrintResult] = useState<ThermalRasterResult | null>(null);
  const [printing, setPrinting] = useState<string | null>(null);
  const [printNote, setPrintNote] = useState<string | null>(null);
  const [resetSecondsLeft, setResetSecondsLeft] = useState<number>(kiosk.autoResetSec);
  const [caps, setCaps] = useState<DirectPrinterCapabilities>({ webUsb: false, webBluetooth: false, anyDirect: false });

  const thermalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeDynFrame: DynamicFrameTemplate | null = useMemo(
    () => kiosk.frames.find((f) => f.slug === selectedFrameId) ?? null,
    [kiosk.frames, selectedFrameId],
  );
  const effectiveThemeId = activeDynFrame ? 'custom_upload' : selectedFrameId;
  const manifest = getLayoutManifest(effectiveThemeId);
  const rowCount = getThemeRowCount(effectiveThemeId);
  const overlayImg = useSingleImage(activeDynFrame?.overlayImageUrl ?? null);
  const logoImg = useSingleImage(kiosk.logoUrl);

  const slots: ShotSlot[] = useMemo(() => {
    const out: ShotSlot[] = [];
    for (let r = 0; r < rowCount; r++) {
      out.push({ side: 'LEFT', row: r, label: kiosk.kioskCaptureMode === 'solo_4' ? `Pose ${r + 1}` : `Left ${r + 1}` });
    }
    if (kiosk.kioskCaptureMode === 'duo_2x4') {
      for (let r = 0; r < rowCount; r++) {
        out.push({ side: 'RIGHT', row: r, label: `Right ${r + 1}` });
      }
    }
    return out;
  }, [rowCount, kiosk.kioskCaptureMode]);

  useEffect(() => {
    setCaps(getDirectPrinterCapabilities());
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamReady(false);
  }, []);

  const releaseMemoryAndReset = useCallback(() => {
    stopCamera();
    for (const u of blobUrlsRef.current) URL.revokeObjectURL(u);
    blobUrlsRef.current = [];
    capturedMapRef.current.clear();
    setCapturedPreviews({});
    setColorDataUrl(null);
    setThermalResult(null);
    setColorPrintResult(null);
    setShareSlug(null);
    sessionRef.current = null;
    setShotIdx(0);
    setCountdown(null);
    setCapturing(false);
    setPrinting(null);
    setPrintNote(null);
    setError(null);
    setCamError(null);
    setViewMode('thermal');
    setResetSecondsLeft(kiosk.autoResetSec);
    setPhase('attract');
  }, [stopCamera, kiosk.autoResetSec]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = useCallback(async () => {
    setCamError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera requires HTTPS or localhost. You can also upload photos below.');
      return;
    }
    try {
      stopCamera();
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play().catch(() => {});
      }
      setCamReady(true);
    } catch {
      setCamError('Camera access was blocked. Allow camera permissions or tap Upload Photo.');
    }
  }, [stopCamera]);

  // Attach stream when entering capture view
  useEffect(() => {
    if (phase === 'capture') {
      void startCamera();
    } else {
      stopCamera();
    }
  }, [phase, startCamera, stopCamera]);

  // Paint thermal preview & digital download QR when entering result phase
  useEffect(() => {
    if (phase !== 'result') return;
    if (thermalCanvasRef.current && thermalResult) {
      thermalCanvasRef.current.width = thermalResult.canvas.width;
      thermalCanvasRef.current.height = thermalResult.canvas.height;
      const ctx = thermalCanvasRef.current.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(thermalResult.canvas, 0, 0);
    }
    if (qrCanvasRef.current && shareSlug && typeof window !== 'undefined') {
      const url = `${window.location.origin}/b/${shareSlug}`;
      qrCanvasRef.current.width = 184;
      qrCanvasRef.current.height = 184;
      const qctx = qrCanvasRef.current.getContext('2d')!;
      drawQrToCanvas(qctx, url, 0, 0, 184, '#14121A', '#FFFFFF');
    }
  }, [phase, thermalResult, shareSlug, viewMode]);

  // Auto-reset countdown on result screen
  useEffect(() => {
    if (phase !== 'result') return;
    setResetSecondsLeft(kiosk.autoResetSec);
    const id = window.setInterval(() => {
      setResetSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          releaseMemoryAndReset();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, kiosk.autoResetSec, releaseMemoryAndReset]);

  const handleStart = async () => {
    setError(null);
    try {
      const created = await api<{ sessionId: string; p1Token: string; shareSlug: string }>(`/api/kiosk/${kiosk.slug}/sessions`, {
        method: 'POST',
        json: {
          frameTemplateId: selectedFrameId,
          filterPreset: activeDynFrame?.defaultFilterPreset ?? kiosk.defaultFilterPreset,
        },
      });
      sessionRef.current = created;
      setShareSlug(created.shareSlug);
      setShotIdx(0);
      setPhase('capture');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start kiosk session.');
    }
  };

  const finishAndRender = useCallback(async () => {
    const sess = sessionRef.current;
    if (!sess) return;
    setPhase('processing');
    setError(null);
    try {
      await api(`/api/kiosk/${kiosk.slug}/sessions/${sess.sessionId}/complete`, {
        method: 'POST',
        token: sess.p1Token,
        json: { captureMode: kiosk.kioskCaptureMode },
      });

      const leftImgs: (PhotoSource | null)[] = Array.from({ length: rowCount }, (_, r) => capturedMapRef.current.get(`LEFT:${r}`) ?? null);
      const rightImgs: (PhotoSource | null)[] = Array.from({ length: rowCount }, (_, r) =>
        kiosk.kioskCaptureMode === 'solo_4'
          ? (capturedMapRef.current.get(`LEFT:${r}`) ?? null)
          : (capturedMapRef.current.get(`RIGHT:${r}`) ?? null),
      );

      const theme = getTheme(effectiveThemeId);
      const fontFamily = activeDynFrame?.defaultFontFamily ?? kiosk.defaultFontFamily;
      await loadThemeFonts(effectiveThemeId, fontFamily);

      const fullCanvas = document.createElement('canvas');
      renderStrip(
        fullCanvas,
        {
          themeId: effectiveThemeId,
          filter: activeDynFrame?.defaultFilterPreset ?? kiosk.defaultFilterPreset,
          left: leftImgs,
          right: rightImgs,
          header: kiosk.defaultHeaderText || kiosk.name || theme.defaults.header,
          footer: kiosk.defaultFooterText || theme.defaults.footer,
          fontFamily,
          fontSize: activeDynFrame?.defaultFontSize ?? 36,
          textColor: activeDynFrame?.defaultTextColor ?? theme.defaults.textColor,
          align: activeDynFrame?.defaultAlign ?? 'center',
          customFrameImage: overlayImg,
          customFrameMode: 'cutout',
          frameBgColor: activeDynFrame?.defaultBgColor ?? '#111111',
          showDateStamp: true,
          date: new Date(),
        },
        1,
      );

      setColorDataUrl(fullCanvas.toDataURL('image/jpeg', 0.92));

      const digitalUrl = typeof window !== 'undefined' ? `${window.location.origin}/b/${sess.shareSlug}` : null;
      const receiptFooter = {
        logoImage: logoImg,
        shopName: kiosk.name,
        dateText: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
        promoMessage: kiosk.defaultFooterText || null,
        qrUrl: kiosk.showQrOnReceipt ? digitalUrl : null,
      };
      const thermal = rasterizeForThermal(fullCanvas, {
        widthMm: kiosk.printerWidthMm,
        ditherMode: kiosk.ditherMode,
        contrast: kiosk.thermalContrast,
        footer: receiptFooter,
      });
      const colorPrint = rasterizeForThermal(fullCanvas, {
        widthMm: kiosk.printerWidthMm,
        ditherMode: 'color',
        footer: receiptFooter,
      });
      setThermalResult(thermal);
      setColorPrintResult(colorPrint);
      setPhase('result');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to finish strip.');
      setPhase('capture');
    }
  }, [kiosk, rowCount, effectiveThemeId, activeDynFrame, overlayImg, logoImg]);

  const storeCapturedBlob = useCallback(
    async (slot: ShotSlot, blob: Blob, nextIdx: number) => {
      const sess = sessionRef.current;
      if (!sess) return;
      const url = URL.createObjectURL(blob);
      blobUrlsRef.current.push(url);
      const img = await loadImage(url);
      const key = `${slot.side}:${slot.row}`;
      capturedMapRef.current.set(key, img);
      setCapturedPreviews((prev) => ({ ...prev, [key]: url }));

      // Upload to storage & register slot
      const pre = await api<Presigned>(`/api/sessions/${sess.sessionId}/frames/presign`, {
        method: 'POST',
        token: sess.p1Token,
        json: { side: slot.side, rowIndex: slot.row + 1, contentType: 'image/jpeg' },
      });
      await putToStorage(pre, blob);
      await api(`/api/sessions/${sess.sessionId}/frames`, {
        method: 'POST',
        token: sess.p1Token,
        json: { side: slot.side, rowIndex: slot.row + 1, key: pre.key },
      });

      if (nextIdx >= slots.length) {
        await finishAndRender();
      } else {
        setShotIdx(nextIdx);
      }
    },
    [slots.length, finishAndRender],
  );

  const captureCurrentSlot = async () => {
    if (capturing || shotIdx >= slots.length) return;
    if (!videoRef.current || !camReady) {
      fileInputRef.current?.click();
      return;
    }
    setCapturing(true);
    setError(null);
    try {
      for (let c = 3; c >= 1; c--) {
        setCountdown(c);
        await sleep(850);
      }
      setCountdown(null);
      setFlashKey((k) => k + 1);
      const blob = await captureFromVideo(videoRef.current, mirrorCam, manifest.slotAspect);
      await storeCapturedBlob(slots[shotIdx], blob, shotIdx + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Capture failed. Please try again.');
    } finally {
      setCountdown(null);
      setCapturing(false);
    }
  };

  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || capturing || shotIdx >= slots.length) return;
    setCapturing(true);
    setError(null);
    try {
      const blob = await captureFromFile(file, manifest.slotAspect);
      await storeCapturedBlob(slots[shotIdx], blob, shotIdx + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setCapturing(false);
    }
  };

  const logThermalPrint = (method: 'browser' | 'webusb' | 'bluetooth') => {
    void fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'thermal_print_triggered',
        widthMm: kiosk.printerWidthMm,
        ditherMode: kiosk.ditherMode,
        method,
        themeId: selectedFrameId,
        businessId: kiosk.id,
        sessionId: sessionRef.current?.sessionId,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const triggerPrint = async (method: 'browser' | 'webusb' | 'bluetooth') => {
    const activeResult = method === 'browser' && viewMode === 'color' ? colorPrintResult ?? thermalResult : thermalResult;
    if (!activeResult || printing) return;
    setPrinting(method);
    setPrintNote(null);
    setError(null);
    try {
      if (method === 'webusb') await printEscPosViaWebUsb(activeResult);
      else if (method === 'bluetooth') await printEscPosViaBluetooth(activeResult);
      else await printThermalViaBrowser(activeResult);
      logThermalPrint(method);
      setPrintNote(method === 'browser' && viewMode === 'color' ? 'Color strip sent to printer ✓' : 'Receipt sent to printer ✓');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Printer unavailable — guests can still scan the QR code for their digital copy.');
    } finally {
      setPrinting(null);
    }
  };

  /* ───────────────────────────── 1. ATTRACT SCREEN ───────────────────────────── */
  if (phase === 'attract') {
    const previewDyn = activeDynFrame;
    const selectableFrames = kiosk.frames;

    return (
      <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-white px-6 py-8 md:px-12 md:py-10">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            {kiosk.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={kiosk.logoUrl} alt={`${kiosk.name} logo`} className="h-11 w-auto max-w-[160px] object-contain" />
            )}
            <div>
              <p className="eyebrow text-fiji">In-Person Photobooth Kiosk</p>
              <p className="font-sans text-sm font-medium uppercase tracking-[0.18em] text-ink">{kiosk.name}</p>
            </div>
          </div>
          <span className="border border-hairline bg-mist px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
            {kiosk.kioskCaptureMode === 'solo_4' ? '4 Poses' : `${slots.length} Poses`} · {kiosk.printerWidthMm}mm Receipt
          </span>
        </div>

        <div className="mx-auto my-8 grid w-full max-w-5xl items-center gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-14">
          {/* Active frame preview */}
          <div className="mx-auto w-full max-w-[240px] border border-hairline bg-mist p-5 shadow-card sm:max-w-[270px]">
            <SampleStrip
              themeId={effectiveThemeId}
              scale={0.25}
              overrides={{
                header: kiosk.defaultHeaderText || kiosk.name,
                footer: kiosk.defaultFooterText || '',
                filter: previewDyn?.defaultFilterPreset ?? kiosk.defaultFilterPreset,
                fontFamily: previewDyn?.defaultFontFamily ?? kiosk.defaultFontFamily,
                customFrameImage: overlayImg,
                frameBgColor: previewDyn?.defaultBgColor ?? '#111111',
              }}
            />
          </div>

          {/* Center CTA & optional multi-frame picker */}
          <div className="text-center md:text-left">
            <p className="eyebrow text-fiji">Welcome to {kiosk.name}</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              Step Up &amp; Smile
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-taupe">
              Take {slots.length} quick poses right here, print your instant monochrome receipt strip, and scan the QR code to keep your full-color digital copy.
            </p>

            {selectableFrames.length > 1 && (
              <div className="mt-7">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-taupe">Choose Your Frame</p>
                <div className="mt-2.5 flex flex-wrap justify-center gap-2 md:justify-start">
                  {selectableFrames.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFrameId(f.slug)}
                      className={`min-h-[44px] border px-4 py-2 text-xs font-medium transition ${
                        selectedFrameId === f.slug
                          ? 'border-fiji bg-fiji text-white'
                          : 'border-hairline bg-mist text-ink hover:border-ink/40'
                      }`}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {error}
              </p>
            )}

            <div className="mt-8">
              <button
                type="button"
                onClick={handleStart}
                className="fiji-btn min-h-[60px] w-full px-12 text-sm sm:w-auto"
              >
                Tap to Start →
              </button>
            </div>
          </div>
        </div>

        <p className="text-center font-mono text-[10px] uppercase tracking-[0.26em] text-taupe">
          Powered by Fun Shot · Private digital copy auto-deletes after 48 hours
        </p>
      </div>
    );
  }

  /* ───────────────────────────── 2. CAPTURE SCREEN ───────────────────────────── */
  if (phase === 'capture' || phase === 'processing') {
    const activeSlot = slots[Math.min(shotIdx, slots.length - 1)];

    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#141719] text-white">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 md:px-10">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#7BD3D8]">{kiosk.name}</p>
            <h2 className="mt-0.5 text-sm font-medium uppercase tracking-[0.18em]">
              {phase === 'processing'
                ? 'Developing Your Strip…'
                : `Shot ${shotIdx + 1} of ${slots.length} · ${activeSlot?.label}`}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMirrorCam((m) => !m)}
              className="min-h-[42px] border border-white/20 px-3.5 text-[10px] font-mono uppercase tracking-[0.18em] text-white/85 hover:border-white"
            >
              Mirror: {mirrorCam ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={releaseMemoryAndReset}
              className="min-h-[42px] border border-white/20 px-3.5 text-[10px] font-mono uppercase tracking-[0.18em] text-white/75 hover:border-white hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>

        <div className="mx-auto grid flex-1 w-full max-w-6xl items-center gap-6 overflow-y-auto px-5 py-6 lg:grid-cols-[1fr_280px]">
          {/* Live Camera Stage */}
          <div className="relative mx-auto w-full max-w-2xl overflow-hidden border border-white/15 bg-black">
            <div className="relative" style={{ aspectRatio: `${manifest.slotW} / ${manifest.slotH}`, maxHeight: '64vh', margin: '0 auto' }}>
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${mirrorCam ? '-scale-x-100' : ''}`}
                style={{ filter: FILTER_CSS[activeDynFrame?.defaultFilterPreset ?? kiosk.defaultFilterPreset] }}
              />

              {countdown !== null && (
                <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/25">
                  <span key={countdown} className="count-pop font-display text-8xl font-bold text-white drop-shadow-lg sm:text-9xl">
                    {countdown}
                  </span>
                </div>
              )}

              {flashKey > 0 && (
                <div key={flashKey} className="flash pointer-events-none absolute inset-0 z-40 bg-white" />
              )}

              {phase === 'processing' && (
                <div className="absolute inset-0 z-40 grid place-items-center bg-black/70">
                  <p className="font-mono text-xs uppercase tracking-[0.26em] text-white">Preparing Print &amp; QR…</p>
                </div>
              )}
            </div>
          </div>

          {/* Shot thumbnails + capture button */}
          <div className="flex flex-col justify-between gap-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">Progress</p>
              <div className="mt-3 grid grid-cols-4 gap-2 lg:grid-cols-2">
                {slots.map((sl, i) => {
                  const thumb = capturedPreviews[`${sl.side}:${sl.row}`];
                  return (
                    <div
                      key={`${sl.side}-${sl.row}`}
                      className={`relative aspect-[5/6] overflow-hidden border ${
                        i === shotIdx ? 'border-[#7BD3D8]' : 'border-white/15'
                      } bg-white/5`}
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt={sl.label} className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full place-items-center font-mono text-[10px] text-white/45">
                          {sl.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {camError && <p className="text-xs text-amber-300">{camError}</p>}
            {error && <p className="text-xs text-red-300">{error}</p>}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={captureCurrentSlot}
                disabled={capturing || phase === 'processing'}
                className="min-h-[58px] w-full bg-fiji px-6 text-xs font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-[#17585c] disabled:opacity-50"
              >
                {capturing
                  ? countdown !== null
                    ? `Get Ready (${countdown})…`
                    : 'Saving Shot…'
                  : camReady
                    ? `Snap ${activeSlot?.label}`
                    : `Upload ${activeSlot?.label}`}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={capturing || phase === 'processing'}
                className="min-h-[44px] w-full border border-white/25 text-[10px] font-mono uppercase tracking-[0.2em] text-white/80 hover:border-white"
              >
                Or Choose Photo From Device
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFallbackFile} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ───────────────────────────── 3. RESULT & PRINT SCREEN ───────────────────────────── */
  const digitalLink = shareSlug && typeof window !== 'undefined' ? `${window.location.origin}/b/${shareSlug}` : '';

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-white px-5 py-7 md:px-12 md:py-10">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-hairline pb-4">
        <div>
          <p className="eyebrow text-fiji">{kiosk.name} · Ready to Print</p>
          <h1 className="mt-1 font-sans text-lg font-medium uppercase tracking-[0.2em] text-ink">
            Your Photo Strip Is Ready
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="border border-hairline bg-mist px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
            Resetting in {resetSecondsLeft}s
          </span>
          <button
            type="button"
            onClick={releaseMemoryAndReset}
            className="fiji-outline-btn min-h-[44px] px-5 py-2 text-[10px]"
          >
            Done / Next Guest
          </button>
        </div>
      </div>

      <div className="mx-auto my-6 grid w-full max-w-5xl flex-1 items-start gap-8 md:grid-cols-[minmax(0,320px)_1fr] md:gap-12">
        {/* Left: Instant thermal 1-bit preview + Color toggle */}
        <div className="flex flex-col items-center">
          <div className="mb-3 grid w-full max-w-[260px] grid-cols-2 border border-hairline bg-mist p-1">
            <button
              type="button"
              onClick={() => setViewMode('thermal')}
              className={`py-2 font-mono text-[10px] uppercase tracking-[0.18em] transition ${
                viewMode === 'thermal' ? 'bg-ink text-white' : 'text-taupe hover:text-ink'
              }`}
            >
              Thermal ({kiosk.printerWidthMm}mm)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('color')}
              className={`py-2 font-mono text-[10px] uppercase tracking-[0.18em] transition ${
                viewMode === 'color' ? 'bg-fiji text-white' : 'text-taupe hover:text-ink'
              }`}
            >
              Color Digital
            </button>
          </div>

          <div className="max-h-[58vh] w-full max-w-[280px] overflow-y-auto border border-hairline bg-[#EEF1F2] p-4">
            {viewMode === 'thermal' ? (
              <div className="mx-auto w-full max-w-[220px] bg-white p-2 shadow-card">
                <canvas
                  ref={thermalCanvasRef}
                  className="block h-auto w-full"
                />
              </div>
            ) : (
              colorDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={colorDataUrl} alt="Full color strip preview" className="mx-auto block h-auto w-full shadow-card" />
              )
            )}
          </div>
        </div>

        {/* Right: Large Print Receipt button + Scannable QR fail-safe */}
        <div className="space-y-6">
          <div className="border border-hairline bg-mist p-6 sm:p-8">
            <p className="eyebrow text-fiji">Instant Receipt Print</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Print Your Strip</h2>
            <p className="mt-2 text-xs leading-relaxed text-taupe">
              Formatted at {kiosk.printerWidthMm}mm with {kiosk.ditherMode.replace('_', ' ')} dithering.
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => triggerPrint('browser')}
                disabled={!thermalResult || !!printing}
                className="fiji-btn min-h-[58px] w-full text-sm"
              >
                {printing === 'browser'
                  ? 'Opening Print Dialog…'
                  : viewMode === 'color'
                    ? `Print Color Strip (${kiosk.printerWidthMm}mm)`
                    : `Print B&W Receipt (${kiosk.printerWidthMm}mm)`}
              </button>

              {caps.anyDirect && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {caps.webUsb && (
                    <button
                      type="button"
                      onClick={() => triggerPrint('webusb')}
                      disabled={!thermalResult || !!printing}
                      className="fiji-outline-btn min-h-[46px] bg-white px-4 text-[10px]"
                    >
                      {printing === 'webusb' ? 'Printing USB…' : 'Silent USB Print'}
                    </button>
                  )}
                  {caps.webBluetooth && (
                    <button
                      type="button"
                      onClick={() => triggerPrint('bluetooth')}
                      disabled={!thermalResult || !!printing}
                      className="fiji-outline-btn min-h-[46px] bg-white px-4 text-[10px]"
                    >
                      {printing === 'bluetooth' ? 'Printing BLE…' : 'Silent Bluetooth Print'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {printNote && <p className="mt-3 font-mono text-xs text-fiji">{printNote}</p>}
            {error && <p className="mt-3 text-xs text-red-700">{error}</p>}
          </div>

          {/* Scannable QR Code for full-color digital download */}
          <div className="flex flex-col items-center gap-5 border border-hairline bg-white p-6 sm:flex-row">
            <div className="shrink-0 border border-hairline bg-white p-2">
              <canvas ref={qrCanvasRef} className="block h-[156px] w-[156px]" style={{ imageRendering: 'pixelated' }} />
            </div>
            <div className="text-center sm:text-left">
              <p className="eyebrow text-fiji">Scan for Full-Color Copy</p>
              <h3 className="mt-1.5 font-sans text-base font-medium text-ink">Keep PNG, JPG &amp; MP4 on Your Phone</h3>
              <p className="mt-2 text-xs leading-relaxed text-taupe">
                Point your phone camera at the QR code to download your full-color strip directly—works even if the receipt printer is offline.
              </p>
              {digitalLink && (
                <p className="mt-2.5 break-all font-mono text-[10px] text-ink/70">{digitalLink}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
