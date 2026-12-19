'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getDirectPrinterCapabilities,
  printEscPosViaBluetooth,
  printEscPosViaWebUsb,
  type DirectPrinterCapabilities,
} from '@/lib/media/escpos';
import {
  printThermalViaBrowser,
  rasterizeForThermal,
  type DitherMode,
  type PrinterWidthMm,
  type ThermalRasterResult,
  type ThermalReceiptFooter,
} from '@/lib/media/thermal';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Returns a freshly rendered full-res HTMLCanvasElement (e.g. 1200×3200 strip). */
  buildSourceCanvas: () => Promise<HTMLCanvasElement>;
  initialWidthMm?: PrinterWidthMm;
  initialDitherMode?: DitherMode;
  initialContrast?: number;
  footer?: ThermalReceiptFooter | null;
  onPrinted?: (meta: { widthMm: PrinterWidthMm; ditherMode: DitherMode; method: 'browser' | 'webusb' | 'bluetooth' }) => void;
}

const DITHER_OPTIONS: { id: DitherMode; label: string; hint: string }[] = [
  { id: 'atkinson', label: 'Atkinson', hint: 'Best for faces & skin tones' },
  { id: 'floyd_steinberg', label: 'Floyd-Steinberg', hint: 'Fine detailed grain' },
  { id: 'threshold', label: 'Threshold', hint: 'High-contrast graphic look' },
];

export function ThermalPrintModal({
  open,
  onClose,
  buildSourceCanvas,
  initialWidthMm = 58,
  initialDitherMode = 'atkinson',
  initialContrast = 1.0,
  footer = null,
  onPrinted,
}: Props) {
  const [widthMm, setWidthMm] = useState<PrinterWidthMm>(initialWidthMm);
  const [ditherMode, setDitherMode] = useState<DitherMode>(initialDitherMode);
  const [contrast, setContrast] = useState<number>(initialContrast);
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null);
  const [result, setResult] = useState<ThermalRasterResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [caps, setCaps] = useState<DirectPrinterCapabilities>({ webUsb: false, webBluetooth: false, anyDirect: false });
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setCaps(getDirectPrinterCapabilities());
  }, []);

  useEffect(() => {
    setWidthMm(initialWidthMm);
    setDitherMode(initialDitherMode);
    setContrast(initialContrast);
  }, [initialWidthMm, initialDitherMode, initialContrast, open]);

  // Build source strip canvas once when modal opens
  useEffect(() => {
    if (!open) {
      setSourceCanvas(null);
      setResult(null);
      setError(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    buildSourceCanvas()
      .then((c) => {
        if (alive) setSourceCanvas(c);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : 'Failed to prepare thermal receipt');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [open, buildSourceCanvas]);

  // Re-rasterize immediately when settings change
  useEffect(() => {
    if (!sourceCanvas) return;
    try {
      const r = rasterizeForThermal(sourceCanvas, {
        widthMm,
        ditherMode,
        contrast,
        footer,
      });
      setResult(r);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Thermal dithering failed');
    }
  }, [sourceCanvas, widthMm, ditherMode, contrast, footer]);

  // Paint the 1-bit raster into the visible preview canvas
  useEffect(() => {
    const el = previewRef.current;
    if (!el || !result) return;
    el.width = result.width;
    el.height = result.height;
    const ctx = el.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(result.canvas, 0, 0);
  }, [result]);

  if (!open) return null;

  const handleBrowserPrint = async () => {
    if (!result) return;
    setPrinting('browser');
    setError(null);
    try {
      await printThermalViaBrowser(result);
      onPrinted?.({ widthMm, ditherMode, method: 'browser' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Print failed');
    } finally {
      setPrinting(null);
    }
  };

  const handleDirectPrint = async (kind: 'webusb' | 'bluetooth') => {
    if (!result) return;
    setPrinting(kind);
    setError(null);
    try {
      if (kind === 'webusb') await printEscPosViaWebUsb(result);
      else await printEscPosViaBluetooth(result);
      onPrinted?.({ widthMm, ditherMode, method: kind });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Direct printer connection cancelled or failed. Try OS Print Receipt instead.');
    } finally {
      setPrinting(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thermal receipt print preview"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden border border-hairline bg-white shadow-elevated">
        <div className="flex items-center justify-between border-b border-hairline bg-mist px-6 py-4">
          <div>
            <p className="eyebrow text-fiji">Thermal Receipt Printer</p>
            <h2 className="mt-1 font-sans text-base font-medium uppercase tracking-[0.18em] text-ink">
              1-Bit Dithered Print Preview
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close thermal print modal"
            className="grid h-9 w-9 place-items-center border border-hairline bg-white text-lg text-ink transition hover:border-ink"
          >
            ×
          </button>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-6 md:grid-cols-[minmax(0,260px)_1fr]">
          {/* Left: Authentic thermal paper roll preview */}
          <div className="flex flex-col items-center">
            <div className="w-full max-h-[58vh] overflow-y-auto border border-hairline bg-[#EEF1F2] p-4">
              {loading && (
                <p className="py-20 text-center font-mono text-[11px] uppercase tracking-widest text-taupe">
                  Preparing preview…
                </p>
              )}
              {!loading && result && (
                <div className="mx-auto w-full max-w-[220px] bg-white p-2 shadow-card">
                  <canvas
                    ref={previewRef}
                    className="block h-auto w-full"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              )}
            </div>
            {result && (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-taupe">
                {result.width} × {result.height} dots · {result.widthMm}mm · {result.durationMs}ms
              </p>
            )}
          </div>

          {/* Right: Controls & Print actions */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              {/* Paper width toggle */}
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">Paper Width</p>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {([58, 80] as PrinterWidthMm[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWidthMm(w)}
                      className={`border px-4 py-2.5 text-left transition ${
                        widthMm === w
                          ? 'border-fiji bg-fiji text-white'
                          : 'border-hairline bg-mist text-ink hover:border-ink/40'
                      }`}
                    >
                      <p className="font-mono text-xs font-bold">{w}mm Roll</p>
                      <p className={`mt-0.5 text-[10px] ${widthMm === w ? 'text-white/85' : 'text-taupe'}`}>
                        {w === 58 ? '384 dots (mini receipt)' : '576 dots (POS wide)'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dither algorithm */}
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">Dither Mode</p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {DITHER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDitherMode(opt.id)}
                      className={`border px-3 py-2.5 text-left transition ${
                        ditherMode === opt.id
                          ? 'border-ink bg-ink text-white'
                          : 'border-hairline bg-white text-ink hover:border-ink/40'
                      }`}
                    >
                      <p className="text-xs font-semibold">{opt.label}</p>
                      <p className={`mt-0.5 text-[10px] leading-snug ${ditherMode === opt.id ? 'text-white/75' : 'text-taupe'}`}>
                        {opt.hint}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Contrast slider */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="thermal-contrast" className="font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">
                    Contrast Bias
                  </label>
                  <span className="font-mono text-xs font-semibold text-ink">{contrast.toFixed(2)}×</span>
                </div>
                <input
                  id="thermal-contrast"
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="mt-2 h-1.5 w-full cursor-pointer accent-fiji"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] uppercase tracking-wider text-taupe">
                  <span>Softer (0.6)</span>
                  <span>Balanced (1.0)</span>
                  <span>Crisp (1.6)</span>
                </div>
              </div>

              {error && (
                <p role="alert" className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </p>
              )}
            </div>

            <div className="space-y-2.5 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={handleBrowserPrint}
                disabled={!result || !!printing}
                className="fiji-btn min-h-[48px] w-full"
              >
                {printing === 'browser' ? 'Opening Print Dialog…' : `Print Receipt (${widthMm}mm)`}
              </button>

              {caps.anyDirect && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {caps.webUsb && (
                    <button
                      type="button"
                      onClick={() => handleDirectPrint('webusb')}
                      disabled={!result || !!printing}
                      className="fiji-outline-btn min-h-[42px] px-4 py-2 text-[10px]"
                    >
                      {printing === 'webusb' ? 'Sending USB…' : 'Direct USB (ESC/POS)'}
                    </button>
                  )}
                  {caps.webBluetooth && (
                    <button
                      type="button"
                      onClick={() => handleDirectPrint('bluetooth')}
                      disabled={!result || !!printing}
                      className="fiji-outline-btn min-h-[42px] px-4 py-2 text-[10px]"
                    >
                      {printing === 'bluetooth' ? 'Sending BLE…' : 'Direct Bluetooth (ESC/POS)'}
                    </button>
                  )}
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-taupe">
                Works on desktop, iPad, and Safari via OS print dialog. Chrome/Edge also support silent direct ESC/POS printing over USB or Bluetooth.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
