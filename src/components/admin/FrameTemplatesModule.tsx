'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, putToStorage, type Presigned } from '@/lib/client/api';
import { compressCustomFrame } from '@/lib/client/media';
import { useSingleImage } from '@/lib/client/useImages';
import {
  CUSTOM_FONTS,
  FILTER_IDS,
  FILTER_LABELS,
  MAX_CUSTOM_FRAME_BYTES,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  TEXT_ALIGNS,
  type CustomFontFamily,
  type DynamicFrameTemplate,
  type FilterId,
  type TextAlign,
} from '@/lib/ids';
import { SampleStrip } from '../StripCanvas';

function slugify(v: string): string {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

interface FormState {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  overlayStorageKey: string;
  overlayPreviewUrl: string | null;
  defaultBgColor: string;
  defaultFilterPreset: FilterId;
  defaultFontFamily: CustomFontFamily;
  defaultFontSize: number;
  defaultTextColor: string;
  defaultAlign: TextAlign;
  sortOrder: number;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  id: null,
  name: '',
  slug: '',
  description: '',
  overlayStorageKey: '',
  overlayPreviewUrl: null,
  defaultBgColor: '#111111',
  defaultFilterPreset: 'natural',
  defaultFontFamily: 'Playfair Display',
  defaultFontSize: 36,
  defaultTextColor: '#FAF8F5',
  defaultAlign: 'center',
  sortOrder: 100,
  isActive: true,
};

export function FrameTemplatesModule() {
  const [templates, setTemplates] = useState<DynamicFrameTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewImg = useSingleImage(form.overlayPreviewUrl);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api<{ templates: DynamicFrameTemplate[] }>('/api/admin/frames');
      setTemplates(r.templates ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load frame templates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onFilePick = async (file?: File | null) => {
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    if (!['image/png', 'image/webp'].includes(file.type)) {
      setError('Frame overlay must be a transparent PNG or WebP image.');
      return;
    }
    if (file.size > MAX_CUSTOM_FRAME_BYTES) {
      setError('Frame overlay must be 8 MB or smaller.');
      return;
    }

    const derivedSlug = form.slug || slugify(form.name || file.name.replace(/\.[^.]+$/, '')) || 'custom_frame';
    if (!form.slug) setForm((f) => ({ ...f, slug: derivedSlug }));

    setUploading(true);
    try {
      const compressed = await compressCustomFrame(file);
      const presign = await api<Presigned>('/api/admin/frames/presign', {
        method: 'POST',
        json: { slug: derivedSlug, contentType: compressed.contentType },
      });
      await putToStorage(presign, compressed.blob);
      const localUrl = URL.createObjectURL(compressed.blob);
      setForm((f) => ({
        ...f,
        overlayStorageKey: presign.key,
        overlayPreviewUrl: localUrl,
      }));
      setStatusMsg('Overlay uploaded to storage. Verify the 8 photo slot guides on the right, then publish.');
    } catch (e: any) {
      setError(e?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description,
        ...(form.overlayStorageKey ? { overlayStorageKey: form.overlayStorageKey } : {}),
        defaultBgColor: form.defaultBgColor,
        defaultFilterPreset: form.defaultFilterPreset,
        defaultFontFamily: form.defaultFontFamily,
        defaultFontSize: form.defaultFontSize,
        defaultTextColor: form.defaultTextColor,
        defaultAlign: form.defaultAlign,
        sortOrder: form.sortOrder,
        isActive: form.isActive,
      };

      if (form.id) {
        await api(`/api/admin/frames/${form.id}`, { method: 'PATCH', json: payload });
        setStatusMsg(`Updated "${form.name}". Changes are live immediately.`);
      } else {
        await api('/api/admin/frames', { method: 'POST', json: payload });
        setStatusMsg(`Published "${form.name}" to the Frame Carousel & Booth Studio!`);
      }
      setForm(EMPTY_FORM);
      setSlugTouched(false);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not save frame template.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (t: DynamicFrameTemplate) => {
    setError(null);
    setStatusMsg(null);
    setSlugTouched(true);
    setForm({
      id: t.id,
      name: t.name,
      slug: t.slug,
      description: t.description ?? '',
      overlayStorageKey: '',
      overlayPreviewUrl: t.overlayImageUrl,
      defaultBgColor: t.defaultBgColor,
      defaultFilterPreset: t.defaultFilterPreset,
      defaultFontFamily: t.defaultFontFamily,
      defaultFontSize: t.defaultFontSize,
      defaultTextColor: t.defaultTextColor,
      defaultAlign: t.defaultAlign,
      sortOrder: t.sortOrder,
      isActive: t.isActive,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleActive = async (t: DynamicFrameTemplate) => {
    await api(`/api/admin/frames/${t.id}`, { method: 'PATCH', json: { isActive: !t.isActive } });
    await load();
  };

  const nudgeOrder = async (t: DynamicFrameTemplate, delta: number) => {
    await api(`/api/admin/frames/${t.id}`, { method: 'PATCH', json: { sortOrder: t.sortOrder + delta } });
    await load();
  };

  const removeTemplate = async (t: DynamicFrameTemplate) => {
    if (!confirm(`Delete frame template "${t.name}" (${t.slug}) permanently?`)) return;
    await api(`/api/admin/frames/${t.id}`, { method: 'DELETE' });
    if (form.id === t.id) setForm(EMPTY_FORM);
    await load();
  };

  return (
    <div className="space-y-10">
      {/* Uploader + Live 8-Slot Cutout Verifier */}
      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <form onSubmit={onSubmit} className="panel space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">{form.id ? 'editing template' : 'new pre-templated frame'}</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                {form.id ? `Edit ${form.name}` : 'Upload Frame Overlay (1200 × 3200 px)'}
              </h2>
            </div>
            {form.id && (
              <button
                type="button"
                className="ghost-btn px-3 py-1.5 text-xs"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setSlugTouched(false);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Transparent PNG/WebP Upload Drop */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-hairline bg-cream/40 p-4">
            <div>
              <p className="text-xs font-semibold text-ink">Transparent PNG / WebP Frame Overlay</p>
              <p className="mt-0.5 text-[11px] text-ink/60">
                1200 × 3200 px base · uploads directly to Object Storage (`/frames/templates/`)
              </p>
              {form.overlayStorageKey && (
                <p className="mt-1 font-mono text-[10px] text-ink/70">✓ {form.overlayStorageKey}</p>
              )}
            </div>
            <div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="ghost-btn px-4 py-2 text-xs"
              >
                {uploading ? 'Uploading…' : form.overlayPreviewUrl ? 'Replace PNG / WebP' : 'Upload PNG / WebP'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/webp"
                hidden
                onChange={(e) => void onFilePick(e.target.files?.[0])}
              />
            </div>
          </div>

          {/* Metadata Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-ink/75">Template Name *</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({ ...f, name, slug: !slugTouched && !f.id ? slugify(name) : f.slug }));
                }}
                placeholder="Cyber Heart 2026"
                className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3.5 py-2.5 text-xs text-ink outline-none focus:border-ink"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink/75">Slug *</span>
              <input
                type="text"
                required
                disabled={!!form.id}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
                }}
                placeholder="cyber_heart_2026"
                className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3.5 py-2.5 font-mono text-xs text-ink outline-none focus:border-ink disabled:opacity-60"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-ink/75">Short Description</span>
            <input
              type="text"
              maxLength={255}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Holographic neon hearts with crisp silver borders."
              className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3.5 py-2.5 text-xs text-ink outline-none focus:border-ink"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-ink/75">Default Bg Fill</span>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={form.defaultBgColor}
                  onChange={(e) => setForm((f) => ({ ...f, defaultBgColor: e.target.value }))}
                  className="h-9 w-9 cursor-pointer rounded-lg border border-hairline"
                />
                <input
                  type="text"
                  value={form.defaultBgColor}
                  onChange={(e) => setForm((f) => ({ ...f, defaultBgColor: e.target.value }))}
                  className="w-full rounded-xl border border-hairline bg-cream/30 px-3 py-2 font-mono text-xs"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink/75">Default Filter Preset</span>
              <select
                value={form.defaultFilterPreset}
                onChange={(e) => setForm((f) => ({ ...f, defaultFilterPreset: e.target.value as FilterId }))}
                className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3 py-2.5 text-xs text-ink"
              >
                {FILTER_IDS.map((fid) => (
                  <option key={fid} value={fid}>
                    {FILTER_LABELS[fid]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink/75">Default Font Family</span>
              <select
                value={form.defaultFontFamily}
                onChange={(e) => setForm((f) => ({ ...f, defaultFontFamily: e.target.value as CustomFontFamily }))}
                className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3 py-2.5 text-xs text-ink"
              >
                {CUSTOM_FONTS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <label className="block">
              <span className="text-xs font-medium text-ink/75">Font Size ({form.defaultFontSize}px)</span>
              <input
                type="range"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                value={form.defaultFontSize}
                onChange={(e) => setForm((f) => ({ ...f, defaultFontSize: Number(e.target.value) }))}
                className="mt-2.5 w-full accent-ink"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink/75">Text Color</span>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={form.defaultTextColor}
                  onChange={(e) => setForm((f) => ({ ...f, defaultTextColor: e.target.value }))}
                  className="h-9 w-9 cursor-pointer rounded-lg border border-hairline"
                />
                <span className="font-mono text-[11px] text-ink/70">{form.defaultTextColor}</span>
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink/75">Text Align</span>
              <select
                value={form.defaultAlign}
                onChange={(e) => setForm((f) => ({ ...f, defaultAlign: e.target.value as TextAlign }))}
                className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3 py-2.5 text-xs text-ink"
              >
                {TEXT_ALIGNS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink/75">Sort Order</span>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                className="mt-1 w-full rounded-xl border border-hairline bg-cream/30 px-3 py-2.5 font-mono text-xs text-ink"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-ink/80">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 accent-ink"
            />
            Publish immediately (`is_active = TRUE` — visible in public Frame Carousel & Booth Studio)
          </label>

          {error && <p className="rounded-xl border border-pop/30 bg-pop/5 px-3.5 py-2.5 text-xs text-pop">{error}</p>}
          {statusMsg && <p className="rounded-xl border border-ink/20 bg-cream px-3.5 py-2.5 text-xs text-ink">{statusMsg}</p>}

          <button
            type="submit"
            disabled={saving || uploading || (!form.id && !form.overlayStorageKey)}
            className="pill-btn px-7 py-3 text-xs"
          >
            {saving ? 'Saving…' : form.id ? 'Save Template Changes' : 'Publish Frame Template'}
          </button>
        </form>

        {/* Live 8-Slot Cutout Verifier */}
        <aside className="panel flex flex-col items-center space-y-4">
          <div className="flex w-full items-center justify-between">
            <div>
              <p className="eyebrow">live 8-slot verifier</p>
              <h3 className="mt-0.5 font-display text-xl font-semibold text-ink">Cutout Alignment Check</h3>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink/75">
              <input
                type="checkbox"
                checked={showGuides}
                onChange={(e) => setShowGuides(e.target.checked)}
                className="h-4 w-4 accent-pop"
              />
              L1–R4 Guides
            </label>
          </div>

          <div className="w-[240px] overflow-hidden rounded-lg border border-hairline shadow-card">
            <SampleStrip
              themeId={form.slug || 'custom_upload'}
              scale={0.35}
              overrides={{
                filter: form.defaultFilterPreset,
                frameBgColor: form.defaultBgColor,
                customFrameImage: previewImg,
                fontFamily: form.defaultFontFamily,
                fontSize: form.defaultFontSize,
                textColor: form.defaultTextColor,
                align: form.defaultAlign,
                showAlignmentGuides: showGuides,
              }}
            />
          </div>

          <p className="text-center text-[11px] leading-relaxed text-ink/60">
            Verify that the dashed <strong>L1–L4</strong> and <strong>R1–R4</strong> photo windows stay unobstructed over sample portraits before publishing.
          </p>
        </aside>
      </div>

      {/* Existing DB Frame Templates */}
      <section className="panel space-y-5">
        <div>
          <p className="eyebrow">frame_templates catalog</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Managed Pre-Templated Frames ({templates.length})
          </h2>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-ink/55">Loading catalog…</p>
        ) : templates.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink/55">
            No admin-uploaded frame templates yet. Built-in themes continue serving automatically.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <div key={t.id} className="flex flex-col justify-between rounded-2xl border border-hairline bg-cream/30 p-4">
                <div className="flex gap-4">
                  <div className="h-32 w-14 shrink-0 overflow-hidden rounded border border-hairline bg-white">
                    <img src={t.overlayImageUrl} alt={t.name} className="h-full w-full object-cover" style={{ backgroundColor: t.defaultBgColor }} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{t.name}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          t.isActive ? 'bg-ink text-white' : 'border border-hairline bg-white text-ink/60'
                        }`}
                      >
                        {t.isActive ? 'Live' : 'Hidden'}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-ink/55">{t.slug}</p>
                    <p className="text-[11px] text-ink/65">
                      Filter: {FILTER_LABELS[t.defaultFilterPreset]} · Order: {t.sortOrder}
                    </p>
                    <p className="text-[11px] text-ink/55">
                      {t.defaultFontFamily} {t.defaultFontSize}px ({t.defaultAlign})
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => toggleActive(t)} className="ghost-btn px-3 py-1.5 text-[11px]">
                    {t.isActive ? 'Unpublish' : 'Publish'}
                  </button>
                  <button type="button" onClick={() => nudgeOrder(t, -10)} className="ghost-btn px-2.5 py-1.5 text-[11px]" title="Move earlier">
                    ↑
                  </button>
                  <button type="button" onClick={() => nudgeOrder(t, 10)} className="ghost-btn px-2.5 py-1.5 text-[11px]" title="Move later">
                    ↓
                  </button>
                  <button type="button" onClick={() => startEdit(t)} className="ghost-btn px-3 py-1.5 text-[11px]">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTemplate(t)}
                    className="rounded-full border border-pop/35 px-3 py-1.5 text-[11px] font-medium text-pop transition hover:bg-pop hover:text-white"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
