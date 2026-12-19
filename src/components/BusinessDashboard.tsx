'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { api, ApiClientError, putToStorage, type Presigned } from '@/lib/client/api';
import { compressCustomFrame, loadImage } from '@/lib/client/media';
import { loadThemeFonts, renderStrip } from '@/lib/frames/render';
import { loadSamplePhotos, sampleStripState } from '@/lib/frames/samples';
import { BUILTIN_THEME_LIST, STUDIO_LAYOUT_LIST } from '@/lib/frames/themes';
import {
  BUSINESS_TYPE_LABELS,
  BUSINESS_TYPES,
  CUSTOM_FONTS,
  DITHER_MODES,
  FILTER_IDS,
  FILTER_LABELS,
  MAX_BUSINESS_LOGO_BYTES,
  MAX_CUSTOM_FRAME_BYTES,
  type BusinessType,
  type CustomFontFamily,
  type DitherMode,
  type DynamicFrameTemplate,
  type FilterId,
  type KioskCaptureMode,
  type PrinterWidthMm,
} from '@/lib/ids';
import type { BusinessProfile, BusinessStats } from '@/lib/server/business';
import { ThermalPrintModal } from './ThermalPrintModal';

interface Props {
  initialBusiness: BusinessProfile;
  initialFrames: DynamicFrameTemplate[];
  initialStats: BusinessStats;
}

export function BusinessDashboard({ initialBusiness, initialFrames, initialStats }: Props) {
  const router = useRouter();
  const [biz, setBiz] = useState<BusinessProfile>(initialBusiness);
  const [frames, setFrames] = useState<DynamicFrameTemplate[]>(initialFrames);
  const [stats, setStats] = useState<BusinessStats>(initialStats);

  // Editable form state
  const [name, setName] = useState(initialBusiness.name);
  const [businessType, setBusinessType] = useState<BusinessType>(initialBusiness.businessType);
  const [websiteUrl, setWebsiteUrl] = useState(initialBusiness.websiteUrl ?? '');
  const [defaultHeaderText, setDefaultHeaderText] = useState(initialBusiness.defaultHeaderText);
  const [defaultFooterText, setDefaultFooterText] = useState(initialBusiness.defaultFooterText);
  const [defaultFilterPreset, setDefaultFilterPreset] = useState<FilterId>(initialBusiness.defaultFilterPreset);
  const [defaultFontFamily, setDefaultFontFamily] = useState<CustomFontFamily>(initialBusiness.defaultFontFamily);
  const [defaultFrameTemplateId, setDefaultFrameTemplateId] = useState(initialBusiness.defaultFrameTemplateId);
  const [printerWidthMm, setPrinterWidthMm] = useState<PrinterWidthMm>(initialBusiness.printerWidthMm);
  const [ditherMode, setDitherMode] = useState<DitherMode>(initialBusiness.ditherMode);
  const [thermalContrast, setThermalContrast] = useState<number>(initialBusiness.thermalContrast);
  const [showQrOnReceipt, setShowQrOnReceipt] = useState<boolean>(initialBusiness.showQrOnReceipt);
  const [autoResetSec, setAutoResetSec] = useState<number>(initialBusiness.autoResetSec);
  const [kioskCaptureMode, setKioskCaptureMode] = useState<KioskCaptureMode>(initialBusiness.kioskCaptureMode);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Logo upload
  const [logoBusy, setLogoBusy] = useState(false);

  // Scoped custom frame upload
  const [newFrameName, setNewFrameName] = useState('');
  const [newFrameBg, setNewFrameBg] = useState('#111111');
  const [newFrameFile, setNewFrameFile] = useState<File | null>(null);
  const [frameBusy, setFrameBusy] = useState(false);

  // Test thermal print modal
  const [testPrintOpen, setTestPrintOpen] = useState(false);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

  const kioskPath = `/kiosk/${biz.slug}`;
  const kioskFullUrl = typeof window !== 'undefined' ? `${window.location.origin}${kioskPath}` : kioskPath;

  const refresh = useCallback(async () => {
    const res = await api<{ business: BusinessProfile; frames: DynamicFrameTemplate[]; stats: BusinessStats }>('/api/business/me');
    setBiz(res.business);
    setFrames(res.frames);
    setStats(res.stats);
  }, []);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await api<{ business: BusinessProfile }>('/api/business/me', {
        method: 'PATCH',
        json: {
          name,
          businessType,
          websiteUrl: websiteUrl.trim() || null,
          defaultHeaderText,
          defaultFooterText,
          defaultFilterPreset,
          defaultFontFamily,
          defaultFrameTemplateId,
          printerWidthMm,
          ditherMode,
          thermalContrast,
          showQrOnReceipt,
          autoResetSec,
          kioskCaptureMode,
        },
      });
      setBiz(res.business);
      setSavedMsg('Settings saved — live on your kiosk immediately.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_BUSINESS_LOGO_BYTES) {
      setError('Logo must be 2 MB or smaller.');
      return;
    }
    if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type)) {
      setError('Logo must be a PNG, WebP, or JPG image.');
      return;
    }
    setLogoBusy(true);
    setError(null);
    try {
      const pre = await api<Presigned>('/api/business/logo/presign', {
        method: 'POST',
        json: { contentType: file.type, sizeBytes: file.size },
      });
      await putToStorage(pre, file);
      const res = await api<{ business: BusinessProfile }>('/api/business/me', {
        method: 'PATCH',
        json: { logoStorageKey: pre.key },
      });
      setBiz(res.business);
      setSavedMsg('Business logo updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setLogoBusy(false);
    }
  };

  const handleRemoveLogo = async () => {
    setLogoBusy(true);
    setError(null);
    try {
      const res = await api<{ business: BusinessProfile }>('/api/business/me', {
        method: 'PATCH',
        json: { logoStorageKey: null },
      });
      setBiz(res.business);
      setLogoImg(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove logo.');
    } finally {
      setLogoBusy(false);
    }
  };

  const handleUploadFrame = async (e: FormEvent) => {
    e.preventDefault();
    if (!newFrameFile) {
      setError('Select a transparent PNG or WebP frame file first.');
      return;
    }
    if (newFrameFile.size > MAX_CUSTOM_FRAME_BYTES) {
      setError('Custom frame must be 8 MB or smaller.');
      return;
    }
    setFrameBusy(true);
    setError(null);
    try {
      const { blob, contentType } = await compressCustomFrame(newFrameFile);
      const pre = await api<Presigned>('/api/business/frames/presign', {
        method: 'POST',
        json: { name: newFrameName || 'custom', contentType, sizeBytes: blob.size },
      });
      await putToStorage(pre, blob);
      await api('/api/business/frames', {
        method: 'POST',
        json: {
          name: newFrameName.trim() || 'Shop Frame',
          overlayStorageKey: pre.key,
          defaultBgColor: newFrameBg,
          defaultFilterPreset,
          defaultFontFamily,
          isActive: true,
        },
      });
      setNewFrameName('');
      setNewFrameFile(null);
      await refresh();
      setSavedMsg('Custom frame uploaded to your kiosk.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Frame upload failed.');
    } finally {
      setFrameBusy(false);
    }
  };

  const toggleFrameActive = async (frame: DynamicFrameTemplate) => {
    setError(null);
    try {
      await api(`/api/business/frames/${frame.id}`, {
        method: 'PATCH',
        json: { isActive: !frame.isActive },
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update frame.');
    }
  };

  const removeFrame = async (frame: DynamicFrameTemplate) => {
    if (!confirm(`Delete "${frame.name}" from your kiosk?`)) return;
    setError(null);
    try {
      await api(`/api/business/frames/${frame.id}`, { method: 'DELETE' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete frame.');
    }
  };

  const handleLogout = async () => {
    await api('/api/business/logout', { method: 'POST' });
    router.push('/business/login');
    router.refresh();
  };

  const openTestPrint = async () => {
    if (biz.logoUrl) {
      try {
        setLogoImg(await loadImage(biz.logoUrl));
      } catch {
        setLogoImg(null);
      }
    } else {
      setLogoImg(null);
    }
    setTestPrintOpen(true);
  };

  const buildSampleTestCanvas = useCallback(async () => {
    const photos = await loadSamplePhotos();
    const activeDyn = frames.find((f) => f.slug === defaultFrameTemplateId && f.isActive) ?? null;
    const base = sampleStripState(activeDyn ? 'custom_upload' : defaultFrameTemplateId, photos);
    let overlayImg: HTMLImageElement | null = null;
    if (activeDyn?.overlayImageUrl) {
      try {
        overlayImg = await loadImage(activeDyn.overlayImageUrl);
      } catch {
        overlayImg = null;
      }
    }
    await loadThemeFonts(activeDyn ? 'custom_upload' : defaultFrameTemplateId, defaultFontFamily);
    const canvas = document.createElement('canvas');
    renderStrip(
      canvas,
      {
        ...base,
        themeId: activeDyn ? 'custom_upload' : defaultFrameTemplateId,
        filter: defaultFilterPreset,
        header: defaultHeaderText || name,
        footer: defaultFooterText || '',
        fontFamily: defaultFontFamily,
        customFrameImage: overlayImg,
        frameBgColor: activeDyn?.defaultBgColor ?? '#111111',
      },
      1,
    );
    return canvas;
  }, [frames, defaultFrameTemplateId, defaultFilterPreset, defaultHeaderText, defaultFooterText, defaultFontFamily, name]);

  const allFrameChoices = useMemo(
    () => [
      ...frames.filter((f) => f.isActive).map((f) => ({ id: f.slug, label: `★ ${f.name} (Your Custom Frame)` })),
      ...BUILTIN_THEME_LIST.map((t) => ({ id: t.id, label: `${t.name} (2×4 Classic)` })),
      ...STUDIO_LAYOUT_LIST.map((t) => ({ id: t.id, label: `${t.name} (Studio Print)` })),
    ],
    [frames],
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-10 md:py-14">
      {/* Header & Kiosk Launch Bar */}
      <div className="flex flex-col justify-between gap-6 border-b border-hairline pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="eyebrow text-fiji">Business Kiosk Dashboard · Active</p>
          <h1 className="mt-2 font-sans text-2xl font-normal uppercase tracking-[0.2em] text-ink sm:text-3xl">
            {biz.name}
          </h1>
          <p className="mt-2 text-xs text-taupe">
            Signed in as <span className="text-ink">{biz.ownerEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border border-hairline bg-mist">
            <span className="px-3 py-2.5 font-mono text-xs text-ink">{kioskPath}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(kioskFullUrl).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="border-l border-hairline bg-white px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink transition hover:bg-fiji hover:text-white"
            >
              {copied ? 'Copied ✓' : 'Copy URL'}
            </button>
          </div>
          <Link href={kioskPath} className="fiji-btn px-6 py-2.5">
            Launch Kiosk →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="border border-hairline bg-white px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-taupe transition hover:border-ink hover:text-ink"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ['Strips Today', String(stats.stripsToday)],
          ['Last 7 Days', String(stats.stripsLast7d)],
          ['Thermal Prints', String(stats.thermalPrints)],
          ['Top Frame', stats.topFrame ? `${stats.topFrame.id} (${stats.topFrame.count})` : '—'],
        ].map(([label, val]) => (
          <div key={label} className="border border-hairline bg-mist p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-taupe">{label}</p>
            <p className="mt-2 truncate font-display text-2xl text-ink">{val}</p>
          </div>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </p>
      )}
      {savedMsg && (
        <p className="mt-6 border border-fiji/30 bg-mist px-4 py-3 text-xs text-fiji">
          {savedMsg}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Branding + Thermal Printer & Kiosk Settings Form */}
        <form onSubmit={handleSaveSettings} className="space-y-8">
          <section className="border border-hairline bg-white p-6 sm:p-8">
            <p className="eyebrow text-fiji">01 · Branding &amp; Defaults</p>
            <h2 className="mt-1.5 font-sans text-base font-medium uppercase tracking-[0.16em] text-ink">
              Venue Identity &amp; Strip Style
            </h2>

            {/* Logo uploader */}
            <div className="mt-6 flex flex-wrap items-center gap-4 border border-hairline bg-mist p-4">
              {biz.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={biz.logoUrl} alt={`${biz.name} logo`} className="h-14 w-auto max-w-[160px] bg-white object-contain p-1.5" />
              ) : (
                <div className="grid h-14 w-28 place-items-center border border-dashed border-hairline bg-white font-mono text-[10px] uppercase text-taupe">
                  No Logo
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="cursor-pointer border border-ink bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white transition hover:border-fiji hover:bg-fiji">
                  {logoBusy ? 'Uploading…' : 'Upload Logo (≤ 2 MB)'}
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    className="hidden"
                    disabled={logoBusy}
                    onChange={handleLogoUpload}
                  />
                </label>
                {biz.logoUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    disabled={logoBusy}
                    className="border border-hairline bg-white px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-taupe hover:border-ink hover:text-ink"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Business Name</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="field mt-1.5" />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Venue Type</label>
                <select value={businessType} onChange={(e) => setBusinessType(e.target.value as BusinessType)} className="field mt-1.5">
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {BUSINESS_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Website / Social URL</label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourcafe.com"
                  className="field mt-1.5"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Default Header Text</label>
                <input
                  type="text"
                  maxLength={80}
                  value={defaultHeaderText}
                  onChange={(e) => setDefaultHeaderText(e.target.value)}
                  className="field mt-1.5"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">
                  Footer / Receipt Promo (≤ 80 chars)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={defaultFooterText}
                  onChange={(e) => setDefaultFooterText(e.target.value)}
                  placeholder="Show this strip for 10% off!"
                  className="field mt-1.5"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Default Frame</label>
                <select
                  value={defaultFrameTemplateId}
                  onChange={(e) => setDefaultFrameTemplateId(e.target.value)}
                  className="field mt-1.5"
                >
                  {allFrameChoices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Default Filter</label>
                <select
                  value={defaultFilterPreset}
                  onChange={(e) => setDefaultFilterPreset(e.target.value as FilterId)}
                  className="field mt-1.5"
                >
                  {FILTER_IDS.map((f) => (
                    <option key={f} value={f}>
                      {FILTER_LABELS[f]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Default Font</label>
                <select
                  value={defaultFontFamily}
                  onChange={(e) => setDefaultFontFamily(e.target.value as CustomFontFamily)}
                  className="field mt-1.5"
                >
                  {CUSTOM_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="border border-hairline bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-fiji">02 · Thermal Printer &amp; Kiosk</p>
                <h2 className="mt-1.5 font-sans text-base font-medium uppercase tracking-[0.16em] text-ink">
                  Receipt Printing &amp; Capture Flow
                </h2>
              </div>
              <button type="button" onClick={openTestPrint} className="fiji-outline-btn px-5 py-2.5 text-[10px]">
                Test Print Preview
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Paper Width</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {([58, 80] as PrinterWidthMm[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setPrinterWidthMm(w)}
                      className={`border py-2.5 font-mono text-xs transition ${
                        printerWidthMm === w ? 'border-fiji bg-fiji text-white' : 'border-hairline bg-mist text-ink'
                      }`}
                    >
                      {w}mm
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Dither Mode</label>
                <select
                  value={ditherMode}
                  onChange={(e) => setDitherMode(e.target.value as DitherMode)}
                  className="field mt-2"
                >
                  {DITHER_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m === 'atkinson' ? 'Atkinson (Best for faces)' : m === 'floyd_steinberg' ? 'Floyd-Steinberg' : 'Threshold'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Thermal Contrast</label>
                  <span className="font-mono text-xs font-semibold text-ink">{thermalContrast.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={thermalContrast}
                  onChange={(e) => setThermalContrast(Number(e.target.value))}
                  className="mt-2 h-1.5 w-full cursor-pointer accent-fiji"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Kiosk Capture Mode</label>
                <select
                  value={kioskCaptureMode}
                  onChange={(e) => setKioskCaptureMode(e.target.value as KioskCaptureMode)}
                  className="field mt-1.5"
                >
                  <option value="duo_2x4">Duo 2×4 (8 shots side-by-side)</option>
                  <option value="solo_4">Solo 4 (4 poses mirrored as twin strip)</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">
                  Auto-Reset Countdown (10–120s)
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={autoResetSec}
                  onChange={(e) => setAutoResetSec(Number(e.target.value))}
                  className="field mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={showQrOnReceipt}
                    onChange={(e) => setShowQrOnReceipt(e.target.checked)}
                    className="h-4 w-4 accent-fiji"
                  />
                  <span>Print scannable QR code on thermal receipt linking guests to their digital strip</span>
                </label>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-hairline pt-6">
              <button type="submit" disabled={saving} className="fiji-btn min-h-[46px] px-8">
                {saving ? 'Saving…' : 'Save Kiosk Settings'}
              </button>
              <button type="button" onClick={openTestPrint} className="fiji-outline-btn min-h-[46px] px-6">
                Test Print
              </button>
            </div>
          </section>
        </form>

        {/* Right: Scoped Custom PNG/WebP Frame Manager */}
        <section className="border border-hairline bg-white p-6 sm:p-8 lg:self-start">
          <p className="eyebrow text-fiji">03 · Kiosk-Only Custom Frames</p>
          <h2 className="mt-1.5 font-sans text-base font-medium uppercase tracking-[0.16em] text-ink">
            Branded PNG / WebP Frames
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-taupe">
            Frames uploaded here are private to <span className="font-mono text-ink">/kiosk/{biz.slug}</span> and never appear on the public Fun Shot home page.
          </p>

          <form onSubmit={handleUploadFrame} className="mt-6 space-y-3.5 border border-hairline bg-mist p-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Frame Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={newFrameName}
                onChange={(e) => setNewFrameName(e.target.value)}
                placeholder="e.g. Summer Matcha Edition"
                className="field mt-1.5"
              />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-end gap-3">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">
                  Transparent PNG / WebP (≤ 8 MB) *
                </label>
                <input
                  type="file"
                  accept="image/png,image/webp"
                  onChange={(e) => setNewFrameFile(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-xs text-ink file:mr-3 file:border file:border-hairline file:bg-white file:px-3 file:py-1.5 file:font-mono file:text-[10px] file:uppercase"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-taupe">Bg Fill</label>
                <input
                  type="color"
                  value={newFrameBg}
                  onChange={(e) => setNewFrameBg(e.target.value)}
                  className="mt-1.5 h-9 w-12 cursor-pointer border border-hairline bg-white p-0.5"
                />
              </div>
            </div>

            <button type="submit" disabled={frameBusy || !newFrameFile} className="fiji-btn w-full py-2.5 text-[10px]">
              {frameBusy ? 'Uploading Frame…' : 'Upload Scoped Frame'}
            </button>
          </form>

          {/* List of business frames */}
          <div className="mt-6 space-y-3">
            {frames.length === 0 ? (
              <p className="border border-dashed border-hairline py-8 text-center text-xs text-taupe">
                No custom venue frames yet. Your kiosk can use any built-in Fun Shot frame or upload your own PNG above.
              </p>
            ) : (
              frames.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-3 border border-hairline p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={f.overlayImageUrl}
                      alt={f.name}
                      className="h-16 w-7 shrink-0 border border-hairline object-cover"
                      style={{ backgroundColor: f.defaultBgColor }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{f.name}</p>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-taupe">
                        {f.isActive ? 'Active on kiosk' : 'Hidden'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFrameActive(f)}
                      className="border border-hairline px-2.5 py-1.5 font-mono text-[10px] uppercase text-ink hover:border-fiji hover:text-fiji"
                    >
                      {f.isActive ? 'Pause' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFrame(f)}
                      className="border border-hairline px-2.5 py-1.5 font-mono text-[10px] uppercase text-taupe hover:border-red-500 hover:text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <ThermalPrintModal
        open={testPrintOpen}
        onClose={() => setTestPrintOpen(false)}
        buildSourceCanvas={buildSampleTestCanvas}
        initialWidthMm={printerWidthMm}
        initialDitherMode={ditherMode}
        initialContrast={thermalContrast}
        footer={{
          logoImage: logoImg,
          shopName: name || biz.name,
          dateText: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
          promoMessage: defaultFooterText || null,
          qrUrl: showQrOnReceipt ? kioskFullUrl : null,
        }}
        onPrinted={({ widthMm, ditherMode: dm, method }) => {
          void fetch('/api/analytics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              event: 'thermal_print_triggered',
              widthMm,
              ditherMode: dm,
              method,
              themeId: defaultFrameTemplateId,
              businessId: biz.id,
            }),
            keepalive: true,
          }).catch(() => {});
        }}
      />
    </div>
  );
}
