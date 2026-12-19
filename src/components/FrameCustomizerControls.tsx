'use client';
import { useRef, useState } from 'react';
import { getTheme } from '@/lib/frames/themes';
import {
  CUSTOM_FONTS,
  MAX_CUSTOM_FRAME_BYTES,
  MAX_FONT_SIZE,
  MAX_TEXT_LEN,
  MIN_FONT_SIZE,
  TEXT_ALIGNS,
  isStudioLayoutTheme,
  type CustomFontFamily,
  type CustomFrameMode,
  type TextAlign,
} from '@/lib/ids';

export interface CustomizerValues {
  header: string;
  footer: string;
  fontFamily: CustomFontFamily;
  fontSize: number;
  textColor: string;
  align: TextAlign;
  showDateStamp: boolean;
  frameBgColor: string;
  customFrameMode: CustomFrameMode;
}

interface Props {
  themeId: string;
  values: CustomizerValues;
  onChange: (patch: Partial<CustomizerValues>) => void;
  /** Called when the user selects a valid PNG/WebP custom frame file (<= 8 MB) */
  onCustomFrameFile?: (file: File) => void | Promise<void>;
  customFrameActive?: boolean;
  uploadingFrame?: boolean;
  showAlignmentGuides?: boolean;
  onToggleGuides?: (show: boolean) => void;
}

const BG_SWATCHES = ['#0D0D0D', '#FFFFFF', '#FAF8F5', '#E8DFD8', '#231F20', '#5A1025', '#17233B'];
const TEXT_SWATCHES = ['#FFFFFF', '#1A1A1A', '#FAF8F5', '#8A0B2D', '#3B2A1A', '#FF3B6B'];
const FONT_CSS_VAR: Record<CustomFontFamily, string> = {
  'Playfair Display': 'var(--font-playfair), Georgia, serif',
  Montserrat: 'var(--font-montserrat), sans-serif',
  'Courier Prime': 'var(--font-courier-prime), monospace',
  Poppins: 'var(--font-poppins), sans-serif',
  'Space Mono': 'var(--font-space-mono), monospace',
  Pacifico: 'var(--font-pacifico), cursive',
  Inter: 'var(--font-inter), sans-serif',
};

export function FrameCustomizerControls({
  themeId,
  values,
  onChange,
  onCustomFrameFile,
  customFrameActive,
  uploadingFrame,
  showAlignmentGuides,
  onToggleGuides,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const theme = getTheme(themeId);
  const isStudio = isStudioLayoutTheme(themeId);

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setFileError(null);
    if (!['image/png', 'image/webp'].includes(file.type)) {
      setFileError('Please upload a PNG or WebP image.');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (file.size > MAX_CUSTOM_FRAME_BYTES) {
      setFileError('Custom frame must be 8 MB or smaller.');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    try {
      await onCustomFrameFile?.(file);
    } catch (e: any) {
      setFileError(e?.message ?? 'Could not process that frame.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Print Layout background color picker (black, white, cream, etc.) */}
      {isStudio && (
        <div className="rounded-2xl border border-hairline bg-cream/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.12em]">Frame color</span>
            <div className="flex flex-wrap items-center gap-2">
              {BG_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Frame color ${hex}`}
                  onClick={() => onChange({ frameBgColor: hex })}
                  className={`h-8 w-8 rounded-full border transition ${
                    values.frameBgColor.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 border-ink ring-2 ring-ink/25'
                      : 'border-ink/20'
                  }`}
                  style={{ background: hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Custom frame color"
                value={values.frameBgColor}
                onChange={(e) => onChange({ frameBgColor: e.target.value })}
                className="h-8 w-8 cursor-pointer rounded-full border border-ink/20 bg-transparent p-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Custom PNG/WebP overlay upload, Frame Mode toggle & background fill */}
      {onCustomFrameFile && !isStudio && (
        <div className="rounded-2xl border border-hairline bg-cream/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em]">Custom PNG / WebP Frame</p>
              <p className="mt-0.5 text-[11px] text-ink/55">
                1200 × 3200 px PNG/WebP · max 8 MB · opaque images auto-cutout around the 8 photo slots
              </p>
            </div>
            <button
              type="button"
              className="ghost-btn px-4 py-2 text-[11px]"
              disabled={uploadingFrame}
              onClick={() => fileRef.current?.click()}
            >
              {uploadingFrame ? 'Uploading…' : customFrameActive ? 'Replace PNG' : 'Upload PNG'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/webp"
              hidden
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </div>

          {fileError && (
            <p role="alert" className="mt-2 text-xs text-pop">
              {fileError}
            </p>
          )}

          {themeId === 'custom_upload' && (
            <div className="mt-4 space-y-3.5 border-t border-hairline pt-3.5">
              {/* Frame Mode toggle: Cutout Overlay vs Border / Header-Footer Frame */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-ink/75">Frame Mode</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    className="chip text-left leading-snug"
                    data-on={values.customFrameMode === 'cutout'}
                    onClick={() => onChange({ customFrameMode: 'cutout' })}
                  >
                    Cutout Overlay (Photos Visible in Slots)
                  </button>
                  <button
                    type="button"
                    className="chip text-left leading-snug"
                    data-on={values.customFrameMode === 'border'}
                    onClick={() => onChange({ customFrameMode: 'border' })}
                  >
                    Border / Header-Footer Frame
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink/65">Background / border fill</span>
                <div className="flex flex-wrap items-center gap-2">
                  {BG_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Background ${hex}`}
                      onClick={() => onChange({ frameBgColor: hex })}
                      className={`h-8 w-8 rounded-full border transition ${
                        values.frameBgColor.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 border-ink ring-2 ring-ink/25'
                          : 'border-ink/20'
                      }`}
                      style={{ background: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom background color"
                    value={values.frameBgColor}
                    onChange={(e) => onChange({ frameBgColor: e.target.value })}
                    className="h-8 w-8 cursor-pointer rounded-full border border-ink/20 bg-transparent p-0"
                  />
                </div>
              </div>
              {onToggleGuides && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-ink/75">
                  <input
                    type="checkbox"
                    checked={!!showAlignmentGuides}
                    onChange={(e) => onToggleGuides(e.target.checked)}
                    className="h-4 w-4 accent-pop"
                  />
                  Show 8-slot alignment guides (L1–L4, R1–R4)
                </label>
              )}
            </div>
          )}
        </div>
      )}

      {/* Text inputs */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-ink/65">
          {theme.labels.header}
          <input
            className="field mt-1"
            value={values.header}
            maxLength={MAX_TEXT_LEN}
            onChange={(e) => onChange({ header: e.target.value })}
            placeholder={theme.defaults.header || 'Optional header'}
          />
        </label>
        <label className="block text-xs text-ink/65">
          {theme.labels.footer}
          <input
            className="field mt-1"
            value={values.footer}
            maxLength={MAX_TEXT_LEN}
            onChange={(e) => onChange({ footer: e.target.value })}
            placeholder={theme.defaults.footer || 'Optional footer'}
          />
        </label>
      </div>

      {/* Font Family */}
      <div>
        <p className="mb-2 text-xs text-ink/65">Font family</p>
        <div className="flex flex-wrap gap-1.5">
          {CUSTOM_FONTS.map((font) => (
            <button
              key={font}
              type="button"
              className="chip"
              data-on={values.fontFamily === font}
              style={{ fontFamily: FONT_CSS_VAR[font] }}
              onClick={() => onChange({ fontFamily: font })}
            >
              {font}
            </button>
          ))}
        </div>
      </div>

      {/* Font Size (24–72px) + Alignment */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-ink/65">
            <span>Font size</span>
            <span className="font-mono text-[11px]">{values.fontSize}px</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease font size"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-hairline bg-white text-base hover:border-ink sm:h-8 sm:w-8 sm:text-sm"
              onClick={() => onChange({ fontSize: Math.max(MIN_FONT_SIZE, values.fontSize - 2) })}
            >
              −
            </button>
            <input
              type="range"
              min={MIN_FONT_SIZE}
              max={MAX_FONT_SIZE}
              step={2}
              value={values.fontSize}
              onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
              className="w-full accent-ink"
            />
            <button
              type="button"
              aria-label="Increase font size"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-hairline bg-white text-base hover:border-ink sm:h-8 sm:w-8 sm:text-sm"
              onClick={() => onChange({ fontSize: Math.min(MAX_FONT_SIZE, values.fontSize + 2) })}
            >
              +
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs text-ink/65">Alignment</p>
          <div className="grid grid-cols-3 gap-1.5">
            {TEXT_ALIGNS.map((a) => (
              <button
                key={a}
                type="button"
                className="chip text-center capitalize"
                data-on={values.align === a}
                onClick={() => onChange({ align: a })}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Text Color + Date Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink/65">Text color</span>
          {TEXT_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Text color ${hex}`}
              onClick={() => onChange({ textColor: hex })}
              className={`h-8 w-8 rounded-full border transition ${
                values.textColor.toLowerCase() === hex.toLowerCase()
                  ? 'scale-110 border-ink ring-2 ring-ink/25'
                  : 'border-ink/20'
              }`}
              style={{ background: hex }}
            />
          ))}
          <input
            type="color"
            aria-label="Custom text color"
            value={values.textColor}
            onChange={(e) => onChange({ textColor: e.target.value })}
            className="h-8 w-8 cursor-pointer rounded-full border border-ink/20 bg-transparent p-0"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium">
          <input
            type="checkbox"
            className="h-4 w-4 accent-ink"
            checked={values.showDateStamp}
            onChange={(e) => onChange({ showDateStamp: e.target.checked })}
          />
          Show date stamp
        </label>
      </div>
    </div>
  );
}
