'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/client/api';
import { decodeFile, decodeUrl, peaks, playSnippet, type LoadedAudio } from '@/lib/client/audio';
import type { Track } from '@/lib/client/types';
import { MAX_SNIPPET_SEC, MIN_SNIPPET_SEC } from '@/lib/ids';

export interface MusicSelection {
  audio: LoadedAudio | null;
  startSec: number;
  durationSec: number;
}

interface Props {
  initial: { trackId: string | null; startSec: number; durationSec: number };
  onChange: (s: MusicSelection) => void;
}

const BARS = 120;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function MusicPicker({ initial, onChange }: Props) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [audio, setAudio] = useState<LoadedAudio | null>(null);
  const [start, setStart] = useState(initial.startSec);
  const [dur, setDur] = useState(initial.durationSec || 12);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);
  const raf = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const total = audio?.buffer.duration ?? 0;
  const maxDur = Math.min(MAX_SNIPPET_SEC, Math.max(MIN_SNIPPET_SEC, Math.floor(total)));
  const bars = useMemo(() => (audio ? peaks(audio.buffer, BARS) : []), [audio]);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
    cancelAnimationFrame(raf.current);
    setPlaying(false);
    setProgress(0);
  };

  const choose = async (t: Track) => {
    stop();
    setLoading(true);
    setError(null);
    try {
      const buffer = await decodeUrl(t.audioUrl);
      setAudio({ buffer, title: t.title, trackId: t.id });
      return buffer;
    } catch {
      setError('Could not load that track.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let on = true;
    api<{ tracks: Track[] }>('/api/music')
      .then(async (r) => {
        if (!on) return;
        setTracks(r.tracks);
        const saved = r.tracks.find((t) => t.id === initial.trackId);
        if (saved) {
          setLoading(true);
          const buffer = await decodeUrl(saved.audioUrl).catch(() => null);
          if (on && buffer) setAudio({ buffer, title: saved.title, trackId: saved.id });
          if (on) setLoading(false);
        }
      })
      .catch(() => on && setError('Could not load the track list.'));
    return () => {
      on = false;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    onChange({ audio, startSec: start, durationSec: dur });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio, start, dur]);

  // clamp snippet whenever the track changes
  useEffect(() => {
    if (!audio) return;
    const d = Math.min(dur, maxDur);
    const s = Math.min(start, Math.max(0, total - d));
    if (d !== dur) setDur(d);
    if (s !== start) setStart(Math.round(s * 10) / 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);

  // waveform
  useEffect(() => {
    const c = canvas.current;
    if (!c || !audio) return;
    const ctx = c.getContext('2d')!;
    const { width: w, height: h } = c;
    ctx.clearRect(0, 0, w, h);
    const bw = w / bars.length;
    bars.forEach((p, i) => {
      const t = (i / bars.length) * total;
      const inside = t >= start && t <= start + dur;
      ctx.fillStyle = inside ? '#FF3B6B' : 'rgba(26,26,26,0.22)';
      const bh = Math.max(3, p * h * 0.95);
      ctx.fillRect(i * bw + 1, (h - bh) / 2, Math.max(1, bw - 2), bh);
    });
    if (playing) {
      ctx.fillStyle = '#1A1A1A';
      ctx.fillRect(((start + progress * dur) / total) * w - 1, 0, 2, h);
    }
  }, [bars, start, dur, total, audio, playing, progress]);

  const play = () => {
    if (!audio) return;
    stop();
    const t0 = performance.now();
    stopRef.current = playSnippet(audio.buffer, start, dur, () => {
      cancelAnimationFrame(raf.current);
      setPlaying(false);
      setProgress(0);
    });
    setPlaying(true);
    const tick = () => {
      setProgress(Math.min(1, (performance.now() - t0) / 1000 / dur));
      raf.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const onFile = async (f?: File | null) => {
    if (!f) return;
    stop();
    setError(null);
    setLoading(true);
    try {
      setAudio({ buffer: await decodeFile(f), title: f.name.replace(/\.[^.]+$/, '').slice(0, 40), trackId: null });
      setStart(0);
    } catch {
      setError('That audio file could not be decoded.');
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tracks.map((t) => (
          <button key={t.id} className="chip" data-on={audio?.trackId === t.id} onClick={async () => { await choose(t); setStart(0); }}>
            ♪ {t.title} <span className="opacity-60">· {t.moodTag}</span>
          </button>
        ))}
        <button className="chip border-dashed" onClick={() => fileRef.current?.click()}>+ My own audio</button>
        {audio && <button className="chip" onClick={() => { stop(); setAudio(null); }}>No song</button>}
        <input ref={fileRef} type="file" accept="audio/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>

      {loading && <p className="text-xs text-ink/55">Decoding audio…</p>}
      {error && <p role="alert" className="text-xs text-pop">{error}</p>}

      {audio && (
        <div className="rounded-2xl bg-white/70 p-4">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="truncate font-semibold">{audio.title}</span>
            <span className="font-mono text-ink/55">{fmt(start)} → {fmt(start + dur)} · {dur.toFixed(1)}s</span>
          </div>
          <canvas
            ref={canvas}
            width={720}
            height={72}
            className="mt-3 h-[72px] w-full cursor-pointer rounded-lg bg-cream"
            aria-label="Waveform — click to move the start point"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const t = ((e.clientX - r.left) / r.width) * total - dur / 2;
              setStart(Math.round(Math.max(0, Math.min(total - dur, t)) * 10) / 10);
            }}
          />
          <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
            <label className="block">
              <span className="text-ink/60">Start time ({fmt(start)})</span>
              <input type="range" min={0} max={Math.max(0, total - dur)} step={0.1} value={start} onChange={(e) => setStart(Number(e.target.value))} className="mt-1 w-full accent-pop" />
            </label>
            <label className="block">
              <span className="text-ink/60">Clip length ({dur.toFixed(1)}s)</span>
              <input type="range" min={MIN_SNIPPET_SEC} max={maxDur} step={0.5} value={dur} onChange={(e) => { const d = Number(e.target.value); setDur(d); setStart((s) => Math.min(s, Math.max(0, total - d))); }} className="mt-1 w-full accent-pop" />
            </label>
          </div>
          <button type="button" className="ghost-btn mt-3 w-full sm:w-auto" onClick={playing ? stop : play}>{playing ? '■ Stop' : '▶ Preview snippet'}</button>
          {audio.trackId === null && <p className="mt-2 text-[11px] text-ink/50">Your own audio stays on this device and is only used in your MP4.</p>}
        </div>
      )}
    </div>
  );
}
