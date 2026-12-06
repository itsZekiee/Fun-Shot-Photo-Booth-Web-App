'use client';

export interface LoadedAudio {
  buffer: AudioBuffer;
  title: string;
  /** DB track id, null for a local file that never leaves the browser */
  trackId: string | null;
}

let ctx: AudioContext | null = null;
export function audioContext() {
  ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
  return ctx;
}

const decoded = new Map<string, Promise<AudioBuffer>>();
export function decodeUrl(url: string) {
  let p = decoded.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error('Audio failed to load');
        return r.arrayBuffer();
      })
      .then((ab) => audioContext().decodeAudioData(ab));
    p.catch(() => decoded.delete(url));
    decoded.set(url, p);
  }
  return p;
}

export async function decodeFile(file: File) {
  return audioContext().decodeAudioData(await file.arrayBuffer());
}

/** Min/max peaks for a lightweight waveform. */
export function peaks(buffer: AudioBuffer, bars: number): number[] {
  const data = buffer.getChannelData(0);
  const step = Math.floor(data.length / bars);
  return Array.from({ length: bars }, (_, i) => {
    let max = 0;
    for (let j = i * step; j < (i + 1) * step; j += 8) max = Math.max(max, Math.abs(data[j] ?? 0));
    return max;
  });
}

/** Web Audio preview of the trimmed snippet. Returns a stop() function. */
export function playSnippet(buffer: AudioBuffer, start: number, duration: number, onEnd?: () => void) {
  const ac = audioContext();
  void ac.resume();
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const gain = ac.createGain();
  const t0 = ac.currentTime;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(1, t0 + 0.05);
  gain.gain.setValueAtTime(1, t0 + Math.max(0.06, duration - 0.8));
  gain.gain.linearRampToValueAtTime(0, t0 + duration);
  src.connect(gain).connect(ac.destination);
  src.onended = () => onEnd?.();
  src.start(0, start, duration);
  return () => {
    src.onended = null;
    try {
      src.stop();
    } catch {
      /* already stopped */
    }
    onEnd?.();
  };
}

/** Trim [start, start+duration] to 16-bit PCM WAV (with a short fade-out) for ffmpeg's AAC encoder. */
export function snippetToWav(buffer: AudioBuffer, start: number, duration: number): Uint8Array {
  const sr = buffer.sampleRate;
  const from = Math.floor(start * sr);
  const len = Math.min(Math.floor(duration * sr), buffer.length - from);
  const ch = Math.min(2, buffer.numberOfChannels);
  const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const wr = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  wr(0, 'RIFF');
  out.setUint32(4, 36 + len * ch * 2, true);
  wr(8, 'WAVEfmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, ch, true);
  out.setUint32(24, sr, true);
  out.setUint32(28, sr * ch * 2, true);
  out.setUint16(32, ch * 2, true);
  out.setUint16(34, 16, true);
  wr(36, 'data');
  out.setUint32(40, len * ch * 2, true);
  const chans = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
  const fadeLen = Math.min(len, Math.floor(0.8 * sr));
  for (let i = 0; i < len; i++) {
    const fade = i > len - fadeLen ? (len - i) / fadeLen : 1;
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, chans[c][from + i] * fade));
      out.setInt16(44 + (i * ch + c) * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    }
  }
  return new Uint8Array(out.buffer);
}
