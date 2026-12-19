// Pure zero-dependency ISO/IEC 18004 QR Code generator (Byte mode, Error Correction Level M, Versions 1–10).
// Supports UTF-8 payloads up to 213 bytes (ideal for {APP_URL}/b/{shareSlug} URLs on 58mm & 80mm thermal receipts).

export interface QrMatrix {
  size: number;
  /** Row-major 1-bit array: 1 = dark module, 0 = light module. */
  modules: Uint8Array;
}

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGeneratorPoly(eccLen);
  const rem = new Uint8Array(eccLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[eccLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < eccLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

interface VersionSpec {
  version: number;
  /** Total data codewords for EC Level M */
  dataCodewords: number;
  /** EC codewords per block */
  eccPerBlock: number;
  /** [blockCount, dataCodewordsPerBlock] groups */
  blocks: [number, number][];
  /** Alignment pattern center coordinates */
  align: number[];
}

// Versions 1–10, Error Correction Level M (ISO/IEC 18004 Table 9)
const VERSIONS_M: VersionSpec[] = [
  { version: 1, dataCodewords: 16, eccPerBlock: 10, blocks: [[1, 16]], align: [] },
  { version: 2, dataCodewords: 28, eccPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  { version: 3, dataCodewords: 44, eccPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  { version: 4, dataCodewords: 64, eccPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  { version: 5, dataCodewords: 86, eccPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  { version: 6, dataCodewords: 108, eccPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  { version: 7, dataCodewords: 124, eccPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  { version: 8, dataCodewords: 154, eccPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
  { version: 9, dataCodewords: 182, eccPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
  { version: 10, dataCodewords: 216, eccPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
];

// Precomputed 15-bit format strings for EC Level M (00) + mask 0..7 (with BCH(15,5) & XOR 0x5412)
const FORMAT_BITS_M = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];
// Precomputed 18-bit version info for versions 7..10
const VERSION_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function chooseVersion(byteLen: number): VersionSpec {
  for (const spec of VERSIONS_M) {
    const charCountBits = spec.version <= 9 ? 8 : 16;
    const neededBits = 4 + charCountBits + byteLen * 8;
    if (neededBits <= spec.dataCodewords * 8) return spec;
  }
  throw new Error('QR payload exceeds supported length (max 213 bytes).');
}

function encodeCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bitBuf: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bitBuf.push((val >>> i) & 1);
  };

  // Byte mode indicator (0100) + character count
  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  const maxBits = spec.dataCodewords * 8;
  // Terminator (up to 4 zero bits)
  for (let i = 0; i < 4 && bitBuf.length < maxBits; i++) bitBuf.push(0);
  // Pad to byte boundary
  while (bitBuf.length % 8 !== 0) bitBuf.push(0);

  const data = new Uint8Array(spec.dataCodewords);
  const byteCount = bitBuf.length / 8;
  for (let i = 0; i < byteCount; i++) {
    let b = 0;
    for (let bit = 0; bit < 8; bit++) b = (b << 1) | bitBuf[i * 8 + bit];
    data[i] = b;
  }
  const padBytes = [0xec, 0x11];
  for (let i = byteCount; i < spec.dataCodewords; i++) {
    data[i] = padBytes[(i - byteCount) & 1];
  }

  // Split into RS blocks & interleave data + ECC codewords
  const dataBlocks: Uint8Array[] = [];
  const eccBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [count, len] of spec.blocks) {
    for (let b = 0; b < count; b++) {
      const slice = data.subarray(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      eccBlocks.push(rsComputeEcc(slice, spec.eccPerBlock));
    }
  }

  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  const totalLen = spec.dataCodewords + dataBlocks.length * spec.eccPerBlock;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out[pos++] = blk[i];
    }
  }
  for (let i = 0; i < spec.eccPerBlock; i++) {
    for (const ecc of eccBlocks) {
      out[pos++] = ecc[i];
    }
  }
  return out;
}

function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function penaltyScore(mods: Uint8Array, size: number): number {
  let score = 0;
  const at = (r: number, c: number) => mods[r * size + c];

  // Rule 1: runs of 5+ same color in rows and cols
  for (let r = 0; r < size; r++) {
    let runColor = at(r, 0);
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      const v = at(r, c);
      if (v === runColor) {
        runLen++;
        if (runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runColor = v;
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runColor = at(0, c);
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      const v = at(r, c);
      if (v === runColor) {
        runLen++;
        if (runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runColor = v;
        runLen = 1;
      }
    }
  }

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = at(r, c);
      if (v === at(r, c + 1) && v === at(r + 1, c) && v === at(r + 1, c + 1)) score += 3;
    }
  }

  // Rule 4: dark ratio balance
  let dark = 0;
  for (let i = 0; i < mods.length; i++) dark += mods[i];
  const pct = (dark * 100) / mods.length;
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQr(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  const spec = chooseVersion(bytes.length);
  const size = spec.version * 4 + 17;
  const codewords = encodeCodewords(bytes, spec);

  const isFunc = new Uint8Array(size * size);
  const base = new Uint8Array(size * size);
  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    isFunc[r * size + c] = 1;
    base[r * size + c] = dark ? 1 : 0;
  };

  // Finder patterns + separators
  const drawFinder = (tr: number, tc: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = tr + dr;
        const c = tc + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inOuter &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  for (const cr of spec.align) {
    for (const cc of spec.align) {
      if (isFunc[cr * size + cc]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(cr + dr, cc + dc, dark);
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version info for versions >= 7
  const vBits = VERSION_BITS[spec.version];
  if (vBits !== undefined) {
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(a, b, dark);
      setFunc(b, a, dark);
    }
  }

  // Place data bits in upward/downward 2-column zig-zag
  const raw = new Uint8Array(base);
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (isFunc[r * size + c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        raw[r * size + c] = bit;
      }
    }
  }

  // Try all 8 masks and select the lowest-penalty pattern
  let bestMask = 0;
  let bestScore = Infinity;
  let bestMods = raw;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = new Uint8Array(raw);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r * size + c] && maskBit(mask, r, c)) {
          candidate[r * size + c] ^= 1;
        }
      }
    }
    // Write 15-bit format info
    const fmt = FORMAT_BITS_M[mask];
    const fmtBit = (i: number) => ((fmt >>> i) & 1);
    for (let i = 0; i <= 5; i++) candidate[8 * size + i] = fmtBit(14 - i);
    candidate[8 * size + 7] = fmtBit(8);
    candidate[8 * size + 8] = fmtBit(7);
    candidate[7 * size + 8] = fmtBit(6);
    for (let i = 0; i <= 5; i++) candidate[(5 - i) * size + 8] = fmtBit(5 - i);
    for (let i = 0; i < 8; i++) candidate[8 * size + (size - 8 + i)] = fmtBit(7 - i);
    for (let i = 0; i < 7; i++) candidate[(size - 1 - i) * size + 8] = fmtBit(14 - i);

    const score = penaltyScore(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestMods = candidate;
    }
  }
  void bestMask;

  return { size, modules: bestMods };
}

/**
 * Draws a crisp integer-scaled QR code (with 4-module quiet zone) onto a 2D canvas.
 * Returns the exact pixel size drawn.
 */
export function drawQrToCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  targetSizePx: number,
  darkColor = '#000000',
  lightColor = '#FFFFFF',
): number {
  const qr = encodeQr(text);
  const quiet = 4;
  const totalMods = qr.size + quiet * 2;
  const modulePx = Math.max(2, Math.floor(targetSizePx / totalMods));
  const drawnSize = modulePx * totalMods;
  const ox = Math.round(x + (targetSizePx - drawnSize) / 2);
  const oy = Math.round(y);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = lightColor;
  ctx.fillRect(ox, oy, drawnSize, drawnSize);
  ctx.fillStyle = darkColor;
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r * qr.size + c]) {
        ctx.fillRect(ox + (c + quiet) * modulePx, oy + (r + quiet) * modulePx, modulePx, modulePx);
      }
    }
  }
  ctx.restore();
  return drawnSize;
}
