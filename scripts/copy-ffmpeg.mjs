// Copies the self-hosted ffmpeg.wasm cores into /public/ffmpeg so they are served
// same-origin (required for COOP/COEP + SharedArrayBuffer). Runs on postinstall.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const targets = [
  { pkg: '@ffmpeg/core', out: 'st' },
  { pkg: '@ffmpeg/core-mt', out: 'mt' },
];

for (const { pkg, out } of targets) {
  const src = join(root, 'node_modules', pkg, 'dist', 'esm');
  const dest = join(root, 'public', 'ffmpeg', out);
  if (!existsSync(src)) {
    console.warn(`[copy-ffmpeg] ${pkg} not found, skipping`);
    continue;
  }
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log(`[copy-ffmpeg] ${pkg} -> public/ffmpeg/${out}`);
}
