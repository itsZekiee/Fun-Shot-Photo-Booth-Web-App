'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiClientError, api, forgetHost, loadHost, putToStorage, type Presigned } from '@/lib/client/api';
import { compressCustomFrame } from '@/lib/client/media';
import { columnUrls, type SessionView } from '@/lib/client/types';
import { useImages, useSingleImage } from '@/lib/client/useImages';
import { getTheme } from '@/lib/frames/themes';
import { buildClientInviteUrl } from '@/lib/inviteUrl';
import type { DynamicFrameTemplate, FilterId } from '@/lib/ids';
import { ColumnShooter } from './ColumnShooter';
import { FrameCustomizerControls, type CustomizerValues } from './FrameCustomizerControls';
import { MusicPicker, type MusicSelection } from './MusicPicker';
import { FilterChips, ThemeChips } from './StylePickers';
import { StripCanvas } from './StripCanvas';

function buildCustomizerValues(s: SessionView): CustomizerValues {
  const t = getTheme(s.frameTemplateId);
  return {
    header: s.customTexts.header ?? t.defaults.header,
    footer: s.customTexts.footer ?? t.defaults.footer,
    fontFamily: s.customTexts.fontFamily ?? t.defaults.fontFamily,
    fontSize: s.customTexts.fontSize ?? t.defaults.fontSize,
    textColor: s.customTexts.textColor ?? t.defaults.textColor,
    align: s.customTexts.align ?? t.defaults.align,
    showDateStamp: s.showDateStamp,
    frameBgColor: s.frameBgColor || '#111111',
    customFrameMode: s.customTexts.customFrameMode ?? 'cutout',
  };
}

export function HostBooth({ id }: { id: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<SessionView | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [local, setLocal] = useState<Record<number, string>>({});
  const [pending, setPending] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  // Post-lock Person 1 customization studio state
  const [dynamicTemplates, setDynamicTemplates] = useState<DynamicFrameTemplate[]>([]);
  const [themeId, setThemeId] = useState<string>('torn_paper_bw');
  const [filter, setFilter] = useState<FilterId>('bw_classic');
  const [values, setValues] = useState<CustomizerValues | null>(null);
  const [customFrameUrl, setCustomFrameUrl] = useState<string | null>(null);
  const [uploadingFrame, setUploadingFrame] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [music, setMusic] = useState<MusicSelection>({ audio: null, startSec: 0, durationSec: 12 });
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const initializedStudio = useRef(false);
  const skipFirstSave = useRef(true);

  // Live invite link verification indicator
  const [linkCheck, setLinkCheck] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');

  // Automated invite email form state
  const [p2Email, setP2Email] = useState('');
  const [p1Email, setP1Email] = useState('');
  const [senderName, setSenderName] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const sessionRef = useRef<SessionView | null>(null);
  sessionRef.current = session;

  const hydrateFromSession = useCallback((s: SessionView) => {
    setSession(s);
    if (s.p2Email) setP2Email((prev) => prev || s.p2Email!);
    if (s.p1Email) setP1Email((prev) => prev || s.p1Email!);
    if (!initializedStudio.current) {
      initializedStudio.current = true;
      setThemeId(s.frameTemplateId);
      setFilter(s.filterPreset);
      setValues(buildCustomizerValues(s));
      setCustomFrameUrl(s.customFrameUrl);
      setMusic({ audio: null, startSec: s.music.startSec, durationSec: s.music.durationSec });
    }
  }, []);

  const refresh = useCallback(
    async (t: string) => {
      try {
        const s = await api<SessionView>(`/api/sessions/${id}`, { token: t });
        hydrateFromSession(s);
      } catch (e) {
        if (e instanceof ApiClientError && e.status === 410) setFatal('This booth has expired (48-hour limit). Start a new one!');
        else if (e instanceof ApiClientError && (e.status === 401 || e.status === 404))
          setFatal('This browser does not hold the host key for this booth. Only the device that started it can continue as Person 1.');
        else if (!sessionRef.current) setFatal((e as Error).message);
      }
    },
    [id, hydrateFromSession],
  );

  useEffect(() => {
    const host = loadHost(id);
    if (!host) {
      setFatal('This browser does not hold the host key for this booth. Only the device that started it can continue as Person 1.');
      return;
    }
    setToken(host.token);
    void refresh(host.token);
  }, [id, refresh]);

  // Poll for Person 2 progress once the invite is unlocked
  const status = session?.status;
  useEffect(() => {
    if (!token || !status || status === 'DRAFT_P1_SHOOTING' || status === 'COMPLETED') return;
    const t = setInterval(() => void refresh(token), 4000);
    return () => clearInterval(t);
  }, [token, status, refresh]);

  // Verify the newly unlocked invite link against GET /api/b/[shareSlug]
  const shareSlug = session?.shareSlug;
  useEffect(() => {
    if (!shareSlug || status === 'DRAFT_P1_SHOOTING') return;
    let alive = true;
    setLinkCheck('checking');
    api<SessionView>(`/api/b/${shareSlug}`)
      .then(() => alive && setLinkCheck('ok'))
      .catch(() => alive && setLinkCheck('error'));
    return () => {
      alive = false;
    };
  }, [shareSlug, status]);

  // Debounced auto-save for Person 1's post-lock Customization Studio
  useEffect(() => {
    if (!token || !values || !status || status === 'DRAFT_P1_SHOOTING') return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    setSaveState('saving');
    const t = setTimeout(() => {
      api<SessionView>(`/api/sessions/${id}`, {
        method: 'PATCH',
        token,
        json: {
          frameTemplateId: themeId,
          frameBgColor: values.frameBgColor,
          filterPreset: filter,
          customTexts: {
            header: values.header,
            footer: values.footer,
            fontFamily: values.fontFamily,
            fontSize: values.fontSize,
            textColor: values.textColor,
            align: values.align,
            customFrameMode: values.customFrameMode,
          },
          showDateStamp: values.showDateStamp,
          music: music.audio?.trackId
            ? { trackId: music.audio.trackId, startSec: music.startSec, durationSec: music.durationSec }
            : { trackId: null },
        },
      })
        .then((updated) => {
          setSession(updated);
          setSaveState('saved');
        })
        .catch(() => setSaveState('error'));
    }, 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeId, filter, values, music.audio?.trackId, music.startSec, music.durationSec, status]);

  const serverLeft = useMemo(() => columnUrls(session?.frames ?? [], 'LEFT'), [session?.frames]);
  const serverRight = useMemo(() => columnUrls(session?.frames ?? [], 'RIGHT'), [session?.frames]);
  const mine = [0, 1, 2, 3].map((i) => local[i] ?? serverLeft[i]);
  const mineImgs = useImages(mine);
  const partnerImgs = useImages(serverRight);

  useEffect(() => {
    api<{ templates: DynamicFrameTemplate[] }>('/api/frames')
      .then((r) => setDynamicTemplates(r.templates ?? []))
      .catch(() => {});
  }, []);

  const activeDynamic = useMemo(
    () =>
      dynamicTemplates.find((t) => t.slug === themeId) ??
      (session?.dynamicTemplate?.slug === themeId ? session.dynamicTemplate : null),
    [dynamicTemplates, themeId, session?.dynamicTemplate],
  );
  const effectiveOverlayUrl = activeDynamic?.overlayImageUrl ?? (themeId === 'custom_upload' ? customFrameUrl : null);
  const customFrameImg = useSingleImage(effectiveOverlayUrl);
  const theme = getTheme(themeId);

  const pickTheme = (nextId: string) => {
    const old = getTheme(themeId);
    const next = getTheme(nextId);
    const nextDyn = dynamicTemplates.find((t) => t.slug === nextId);
    setThemeId(nextId);
    if (nextDyn) {
      setFilter(nextDyn.defaultFilterPreset);
      setValues((v) =>
        v
          ? {
              ...v,
              frameBgColor: nextDyn.defaultBgColor,
              fontFamily: nextDyn.defaultFontFamily,
              fontSize: nextDyn.defaultFontSize,
              textColor: nextDyn.defaultTextColor,
              align: nextDyn.defaultAlign,
            }
          : v,
      );
      return;
    }
    setValues((v) =>
      v
        ? {
            ...v,
            header: v.header === old.defaults.header ? next.defaults.header : v.header,
            footer: v.footer === old.defaults.footer ? next.defaults.footer : v.footer,
            fontFamily: v.fontFamily === old.defaults.fontFamily ? next.defaults.fontFamily : v.fontFamily,
            textColor: v.textColor === old.defaults.textColor ? next.defaults.textColor : v.textColor,
          }
        : v,
    );
  };

  const uploadCustomFrame = async (file: File) => {
    if (!token) return;
    setUploadingFrame(true);
    setSaveState('saving');
    try {
      const compressed = await compressCustomFrame(file);
      const presign = await api<Presigned>(`/api/sessions/${id}/custom-frame/presign`, {
        method: 'POST',
        token,
        json: { contentType: compressed.contentType },
      });
      await putToStorage(presign, compressed.blob);
      const updated = await api<SessionView>(`/api/sessions/${id}`, {
        method: 'PATCH',
        token,
        json: { customFrameKey: presign.key, frameTemplateId: 'custom_upload' },
      });
      setSession(updated);
      setThemeId('custom_upload');
      setCustomFrameUrl(updated.customFrameUrl);
      setSaveState('saved');
    } catch (e) {
      setSaveState('error');
      throw e;
    } finally {
      setUploadingFrame(false);
    }
  };

  const onShoot = async (row: number, blob: Blob) => {
    if (!token) return;
    const url = URL.createObjectURL(blob);
    setLocal((l) => ({ ...l, [row]: url }));
    setPending((p) => ({ ...p, [row]: true }));
    try {
      const presign = await api<Presigned>(`/api/sessions/${id}/frames/presign`, {
        method: 'POST',
        token,
        json: { rowIndex: row + 1, contentType: 'image/jpeg' },
      });
      await putToStorage(presign, blob);
      await api(`/api/sessions/${id}/frames`, { method: 'POST', token, json: { rowIndex: row + 1, key: presign.key } });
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

  const onFinish = async () => {
    if (!token) return;
    await api(`/api/sessions/${id}/confirm`, { method: 'POST', token });
    await refresh(token);
  };

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSendingEmail(true);
    setEmailError(null);
    setEmailStatus(null);
    try {
      const r = await api<{ sent: boolean; provider: string; inviteSentAt: string }>(`/api/sessions/${id}/invite-email`, {
        method: 'POST',
        token,
        json: {
          p2Email: p2Email.trim(),
          p1Email: p1Email.trim() || undefined,
          senderName: senderName.trim() || undefined,
          website: honeypot,
        },
      });
      setEmailStatus(
        r.provider === 'resend'
          ? `Invite email sent to ${p2Email.trim()} via funshot!`
          : `Invite email queued for ${p2Email.trim()} (logged in local dev console — add RESEND_API_KEY in production).`,
      );
      await refresh(token);
    } catch (err: any) {
      setEmailError(err?.message ?? 'Could not send invite email');
    } finally {
      setSendingEmail(false);
    }
  };

  const deleteAll = async () => {
    if (!token || !session?.shareSlug) return;
    if (!confirm('Delete this strip permanently? Captures, feedback and any gallery entry are removed.')) return;
    await api(`/api/b/${session.shareSlug}`, { method: 'DELETE', token });
    forgetHost(id);
    window.location.href = '/';
  };

  if (fatal) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-display text-4xl">Hmm.</h1>
        <p className="mt-4 text-sm text-ink/70">{fatal}</p>
        <Link href="/booth" className="pill-btn mt-8">
          Start a new booth
        </Link>
      </div>
    );
  }
  if (!session || !token || !values)
    return <p className="py-32 text-center font-mono text-xs uppercase tracking-widest text-ink/50">Loading booth…</p>;

  const draft = session.status === 'DRAFT_P1_SHOOTING';
  const inviteUrl = session.shareSlug ? buildClientInviteUrl(session.shareSlug) : null;
  const shot = mine.filter(Boolean).length;

  const copy = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">
            person 1 · host · {draft ? 'step 1: shoot left column' : 'step 2: customize & invite'}
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold md:text-5xl">
            {draft ? 'Shoot your left column' : 'Customize & invite your friend'}
          </h1>
          {draft && (
            <p className="mt-2 max-w-xl text-sm text-ink/65">
              Focus on capturing your 4 left-column shots (L1–L4) first. Frame, custom PNG upload, typography, and song customization unlock right after you lock your column.
            </p>
          )}
        </div>
      </div>

      {draft ? (
        <>
          <ColumnShooter
            side="LEFT"
            themeId={themeId}
            customFrameImage={customFrameImg}
            customFrameMode={values.customFrameMode}
            filter={filter}
            mine={mine}
            other={[null, null, null, null]}
            pending={[0, 1, 2, 3].map((i) => !!pending[i])}
            onShoot={onShoot}
            onFinish={onFinish}
            finishLabel="Lock My Column & Unlock Invite"
            finishHint="Lock all four left-column shots (L1–L4) to unlock the Customization Studio, private invite link, and email handoff for Person 2."
            otherTitle="Partner · Right column"
          />
          <div className="mt-8 flex items-center gap-4 rounded-3xl border border-dashed border-ink/25 bg-white p-5 text-sm text-ink/65">
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-white">
              🔒
            </span>
            <div>
              <p className="font-semibold text-ink">Customization &amp; Invite Link Locked</p>
              <p>
                Capture and lock all four left shots ({shot}/4) to customize your frame/text/song and unlock `/b/…`. Until then the invite link stays hidden and returns `403 Forbidden`.
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,340px)_1fr]">
          {/* Sticky live 4-layer strip preview */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-hairline bg-white p-5 shadow-card">
              <div className="mx-auto max-w-[300px] overflow-hidden rounded-[4px] shadow-soft">
                <StripCanvas
                  scale={0.28}
                  state={{
                    themeId,
                    filter,
                    left: mineImgs,
                    right: partnerImgs,
                    header: values.header,
                    footer: values.footer,
                    fontFamily: values.fontFamily,
                    fontSize: values.fontSize,
                    textColor: values.textColor,
                    align: values.align,
                    customFrameImage: customFrameImg,
                    customFrameMode: values.customFrameMode,
                    frameBgColor: values.frameBgColor,
                    showDateStamp: values.showDateStamp,
                    date: new Date(),
                    songTitle: music.audio?.title ?? null,
                    showSlotLabels: true,
                    showAlignmentGuides: themeId === 'custom_upload' && showGuides,
                  }}
                />
              </div>
            </div>
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
              1200 × 3200 · {theme.name} ·{' '}
              {saveState === 'saving'
                ? 'Saving…'
                : saveState === 'saved'
                  ? 'Saved ✓'
                  : saveState === 'error'
                    ? 'Save failed'
                    : 'Locked for P2'}
            </p>
          </div>

          <div className="space-y-6">
            {/* 1. Shareable Invite Link & Live Verification */}
            <div className="panel">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow">
                  {session.status === 'READY_TO_SHARE' && 'invite unlocked'}
                  {session.status === 'P2_IN_PROGRESS' && 'partner is pose-matching'}
                  {session.status === 'COMPLETED' && 'strip complete'}
                </p>
                {linkCheck === 'ok' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    Link verified &amp; active
                  </span>
                )}
                {linkCheck === 'checking' && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink/45">Verifying link…</span>
                )}
                {linkCheck === 'error' && (
                  <span className="rounded-full bg-pop/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase text-pop">
                    Link verification failed
                  </span>
                )}
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold">
                {session.status === 'READY_TO_SHARE' && 'Share this link with Person 2'}
                {session.status === 'P2_IN_PROGRESS' && 'Your friend is matching your poses…'}
                {session.status === 'COMPLETED' && 'Both columns are complete!'}
              </h2>
              {inviteUrl && (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <input
                    readOnly
                    value={inviteUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="field font-mono text-xs"
                    aria-label="Invite link"
                  />
                  <button type="button" className="pill-btn shrink-0 px-6 py-3" onClick={copy}>
                    {copied ? 'Copied ✓' : 'Copy link'}
                  </button>
                  <Link href={`/b/${session.shareSlug}`} target="_blank" className="ghost-btn shrink-0 px-5 py-3">
                    Open ↗
                  </Link>
                </div>
              )}
              {session.status === 'COMPLETED' && inviteUrl && (
                <Link href={`/b/${session.shareSlug}`} className="pop-btn mt-5">
                  Open Export Studio →
                </Link>
              )}
              {session.status !== 'COMPLETED' && (
                <p className="mt-4 text-xs text-ink/55">
                  Customize your frame, text, and song below — Person 2 sees your exact locked style in read-only mode.
                </p>
              )}
            </div>

            {/* 2. Person 1 Post-Lock Customization Studio (strictly host-owned) */}
            <section className="panel space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow">person 1 customization studio</p>
                  <h3 className="mt-1 font-display text-2xl font-semibold">Frame, typography &amp; song</h3>
                </div>
                <span className="rounded-full border border-hairline bg-cream px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-ink/60">
                  Host only
                </span>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-medium text-ink/65">Theme &amp; filter</p>
                <ThemeChips value={themeId} onChange={pickTheme} dynamicTemplates={dynamicTemplates} />
                <FilterChips value={filter} onChange={setFilter} />
              </div>

              <div className="border-t border-hairline pt-4">
                <FrameCustomizerControls
                  themeId={themeId}
                  values={values}
                  onChange={(patch) => setValues((v) => (v ? { ...v, ...patch } : v))}
                  onCustomFrameFile={uploadCustomFrame}
                  customFrameActive={!!customFrameUrl}
                  uploadingFrame={uploadingFrame}
                  showAlignmentGuides={showGuides}
                  onToggleGuides={setShowGuides}
                />
              </div>

              <div className="border-t border-hairline pt-4">
                <p className="mb-2 text-xs font-medium text-ink/65">Song &amp; trim snippet (for MP4 export)</p>
                <MusicPicker initial={session.music} onChange={setMusic} />
              </div>
            </section>

            {/* 3. Automated Person 2 Invite Email */}
            {session.status !== 'COMPLETED' && (
              <form onSubmit={sendInvite} className="panel space-y-4">
                <div>
                  <p className="eyebrow">instant funshot email invite</p>
                  <h3 className="mt-1 font-display text-2xl font-semibold">Send Invite Email</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink/65">
                    Send your friend a warm <strong>funshot</strong> email with a direct button to open `{inviteUrl}`. Add your email too to receive a thank-you copy &amp; strip link after completion.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-ink/65">
                    Friend&apos;s email (Person 2) *
                    <input
                      type="email"
                      required
                      value={p2Email}
                      onChange={(e) => setP2Email(e.target.value)}
                      placeholder="frenny@example.com"
                      className="field mt-1"
                    />
                  </label>
                  <label className="block text-xs text-ink/65">
                    Your email (optional, for thank-you link)
                    <input
                      type="email"
                      value={p1Email}
                      onChange={(e) => setP1Email(e.target.value)}
                      placeholder="you@example.com"
                      className="field mt-1"
                    />
                  </label>
                </div>

                <label className="block text-xs text-ink/65">
                  Your display name (optional)
                  <input
                    type="text"
                    maxLength={60}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Zeke"
                    className="field mt-1"
                  />
                </label>

                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="sr-only"
                />

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button type="submit" className="pop-btn" disabled={sendingEmail || !p2Email.trim()}>
                    {sendingEmail ? 'Sending invite…' : session.inviteSentAt ? 'Resend Invite Email' : 'Send Invite Email 📸'}
                  </button>
                  {session.inviteSentAt && !emailStatus && (
                    <span className="font-mono text-[11px] text-ink/55">Last sent to {session.p2Email}</span>
                  )}
                </div>

                {emailStatus && (
                  <p role="status" className="rounded-xl border border-hairline bg-cream p-3 text-xs text-ink">
                    ✓ {emailStatus}
                  </p>
                )}
                {emailError && (
                  <p role="alert" className="text-xs text-pop">
                    {emailError}
                  </p>
                )}
              </form>
            )}

            <button type="button" className="ghost-btn" onClick={deleteAll}>
              Delete Strip Permanently
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
