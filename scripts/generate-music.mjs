// Generates four original, royalty-free procedural loops into /public/music (22.05 kHz mono WAV, ~32 s each).
// Run: npm run gen:music
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 22050;
const DUR = 32;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'music');
mkdirSync(out, { recursive: true });

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const waves = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  tri: (p) => 4 * Math.abs(p - Math.floor(p + 0.5)) - 1,
  square: (p) => (p % 1 < 0.5 ? 0.6 : -0.6),
  saw: (p) => 2 * (p - Math.floor(p + 0.5)) * 0.7,
};

function note(buf, start, len, freq, wave, amp, decay) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(len * SR);
  let phase = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * decay);
    phase += freq / SR;
    buf[s0 + i] += waves[wave](phase) * env * amp;
  }
}

function drum(buf, start, kind) {
  const s0 = Math.floor(start * SR);
  const len = kind === 'kick' ? 0.22 : kind === 'snare' ? 0.16 : 0.05;
  const n = Math.floor(len * SR);
  let phase = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SR;
    if (kind === 'kick') {
      phase += (130 * Math.exp(-t * 22) + 42) / SR;
      buf[s0 + i] += Math.sin(2 * Math.PI * phase) * Math.exp(-t * 14) * 0.9;
    } else if (kind === 'snare') {
      buf[s0 + i] += (Math.random() * 2 - 1) * Math.exp(-t * 26) * 0.35;
    } else {
      buf[s0 + i] += (Math.random() * 2 - 1) * Math.exp(-t * 90) * 0.12;
    }
  }
}

const presets = [
  { file: 'polaroid-daydream', bpm: 90, base: 60, lead: 'tri', arp: [0, 1, 2, 3, 2, 1, 2, 1], prog: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], kick: [0, 10], snare: [], hat: [4, 12], echo: 0.42 },
  { file: 'pixel-heartbeat', bpm: 124, base: 64, lead: 'square', arp: [0, 2, 1, 3, 0, 2, 3, 2], prog: [[0, 4, 7, 12], [-3, 0, 4, 9], [-7, -3, 0, 5], [-5, -1, 2, 7]], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], echo: 0.22 },
  { file: 'chrome-sunset', bpm: 108, base: 57, lead: 'saw', arp: [0, 1, 2, 1, 3, 2, 1, 0], prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -1, 2, 7]], kick: [0, 8], snare: [8], hat: [2, 6, 10, 14], echo: 0.35 },
  { file: 'candy-pop-hop', bpm: 112, base: 67, lead: 'tri', arp: [0, 3, 1, 3, 2, 3, 1, 3], prog: [[0, 4, 7, 9], [5, 9, 12, 14], [7, 11, 14, 16], [-3, 0, 4, 7]], kick: [0, 6, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], echo: 0.28 },
];

for (const p of presets) {
  const buf = new Float32Array(SR * DUR);
  const step = 60 / p.bpm / 4;
  const steps = Math.floor(DUR / step);
  for (let s = 0; s < steps; s++) {
    const t = s * step;
    const bar = Math.floor(s / 16) % 4;
    const st = s % 16;
    const chord = p.prog[bar];
    if (st % 2 === 0) note(buf, t, step * 2.2, hz(p.base + 12 + chord[p.arp[(st / 2) % p.arp.length]]), p.lead, 0.2, 7);
    if (st === 0 || st === 8) note(buf, t, step * 7, hz(p.base - 12 + chord[0]), 'sine', 0.42, 3.2);
    if (st === 0) for (const c of chord.slice(0, 3)) note(buf, t, step * 15, hz(p.base + c), 'sine', 0.07, 0.6);
    if (p.kick.includes(st)) drum(buf, t, 'kick');
    if (p.snare.includes(st)) drum(buf, t, 'snare');
    if (p.hat.includes(st)) drum(buf, t, 'hat');
  }
  // echo
  const d = Math.floor(step * 3 * SR);
  for (let i = d; i < buf.length; i++) buf[i] += buf[i - d] * p.echo;
  // normalise + edge fades
  let peak = 0;
  for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const fade = Math.floor(0.04 * SR);
  for (let i = 0; i < buf.length; i++) {
    let v = (buf[i] / peak) * 0.85;
    if (i < fade) v *= i / fade;
    if (i > buf.length - fade) v *= (buf.length - i) / fade;
    buf[i] = v;
  }
  const data = Buffer.alloc(44 + buf.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + buf.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(buf.length * 2, 40);
  for (let i = 0; i < buf.length; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(buf[i] * 32767))), 44 + i * 2);
  writeFileSync(join(out, `${p.file}.wav`), data);
  console.log(`wrote ${p.file}.wav`);
}
