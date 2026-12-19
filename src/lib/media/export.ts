'use client';
import { getLayoutManifest } from '../frames/geometry';
import { canvasToBlob, renderStrip, type StripState } from '../frames/render';
import { snippetToWav } from '../client/audio';
import { getFFmpeg } from './ffmpeg';

export type ExportFormat = 'png' | 'jpg' | 'mp4';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function fullStrip(state: StripState) {
  const c = document.createElement('canvas');
  return renderStrip(c, state, 1); // 1200 × 3200
}

export const exportPng = (state: StripState) => canvasToBlob(fullStrip(state), 'image/png');
export const exportJpg = (state: StripState) => canvasToBlob(fullStrip(state), 'image/jpeg', 0.9);
/** Flattened gallery composite (1200 × 3200 JPG). */
export const exportComposite = (state: StripState) => canvasToBlob(fullStrip({ ...state, showSlotLabels: false }), 'image/jpeg', 0.86);

export interface SongClip {
  buffer: AudioBuffer;
  startSec: number;
  durationSec: number;
}

/**
 * MP4 (H.264 + AAC, yuv420p). The strip "develops" row by row (L1+R1 … Lr+Rr)
 * over the length of the selected song snippet. Stills are rendered with the same 4-layer engine
 * at the layout's exact aspect ratio (720×1920 classic, 720×1080 6×2 strip, 1080×720 4R).
 */
export async function exportMp4(
  state: StripState,
  song: SongClip | null,
  onProgress: (pct: number, label: string) => void,
): Promise<Blob> {
  const m = getLayoutManifest(String(state.themeId));
  const total = Math.max(6, song ? song.durationSec : 12);
  onProgress(2, 'Rendering frames');

  const rowIndexes = Array.from({ length: m.rows + 1 }, (_, i) => i);
  const steps = rowIndexes.map((rows) => ({
    ...state,
    showSlotLabels: false,
    left: state.left.map((p, i) => (i < rows ? p : null)),
    right: state.right.map((p, i) => (i < rows ? p : null)),
  }));
  const revealHolds = rowIndexes.slice(0, -1).map((_, idx) => (idx === 0 ? 0.7 : 0.9));
  const holds = [...revealHolds, Math.max(1.5, total - revealHolds.reduce((a, b) => a + b, 0))];

  const stills: Blob[] = [];
  const stillScale = m.mp4W / m.canvasW;
  for (const s of steps) {
    stills.push(await canvasToBlob(renderStrip(document.createElement('canvas'), s, stillScale), 'image/jpeg', 0.92));
    await new Promise((r) => setTimeout(r)); // keep UI responsive
  }

  onProgress(8, 'Loading encoder');
  const { ff, mode } = await getFFmpeg();
  const logs: string[] = [];
  const onLog = ({ message }: { message: string }) => logs.push(message);
  const onProg = ({ progress }: { progress: number }) => onProgress(15 + Math.min(1, Math.max(0, progress)) * 83, `Encoding (${mode === 'multi' ? 'multi' : 'single'}-thread)`);
  ff.on('log', onLog);
  ff.on('progress', onProg);

  const names: string[] = [];
  try {
    let list = '';
    for (let i = 0; i < stills.length; i++) {
      const name = `f${i}.jpg`;
      names.push(name);
      await ff.writeFile(name, new Uint8Array(await stills[i].arrayBuffer()));
      list += `file '${name}'\nduration ${holds[i].toFixed(2)}\n`;
    }
    list += `file '${names[names.length - 1]}'\n`; // concat demuxer quirk: repeat last frame
    await ff.writeFile('list.txt', list);

    const args = ['-f', 'concat', '-safe', '0', '-i', 'list.txt'];
    if (song) {
      await ff.writeFile('song.wav', snippetToWav(song.buffer, song.startSec, song.durationSec));
      args.push('-i', 'song.wav');
    }
    args.push(
      '-vf', `fps=15,scale=${m.mp4W}:${m.mp4H}:flags=lanczos,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-crf', '24', '-pix_fmt', 'yuv420p',
    );
    if (song) args.push('-c:a', 'aac', '-b:a', '160k', '-ar', '44100');
    args.push('-t', total.toFixed(2), '-movflags', '+faststart', 'out.mp4');

    const code = await ff.exec(args);
    if (code !== 0) throw new Error(`ffmpeg exited with ${code}: ${logs.slice(-3).join(' | ')}`);
    const data = (await ff.readFile('out.mp4')) as Uint8Array;
    onProgress(100, 'Done');
    return new Blob([new Uint8Array(data)], { type: 'video/mp4' });
  } finally {
    ff.off('log', onLog);
    ff.off('progress', onProg);
    for (const n of [...names, 'list.txt', 'song.wav', 'out.mp4']) await ff.deleteFile(n).catch(() => {});
  }
}
