import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const SLUG_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'; // no look-alikes (l, o, 0, 1)

export const newToken = () => randomBytes(32).toString('hex');

export const hashToken = (token: string) =>
  createHash('sha256')
    .update((process.env.TOKEN_PEPPER ?? '') + token)
    .digest('hex');

export function verifyToken(token: string | null | undefined, hash: string): boolean {
  if (!token || token.length > 200) return false;
  const a = Buffer.from(hashToken(token));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function newSlug(length = 10): string {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  return out;
}

export const randomId = (length = 10) => randomBytes(length).toString('hex').slice(0, length);
