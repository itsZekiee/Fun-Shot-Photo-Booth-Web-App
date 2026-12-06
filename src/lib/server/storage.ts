import { createHmac, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ApiError } from './http';

const KEY_RE = /^[a-zA-Z0-9][a-zA-Z0-9/_\-.]{2,200}$/;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/webp'] as const;
export const ALLOWED_FRAME_TYPES = ['image/png', 'image/webp'] as const;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/webp', 'image/png'] as const;

export const LOCAL_ROOT = path.join(process.cwd(), '.data', 'uploads');

export function assertSafeKey(key: string) {
  if (!KEY_RE.test(key) || key.includes('..') || key.includes('//')) throw new ApiError(400, 'Invalid storage key');
}

function bucketName(): string {
  return process.env.S3_BUCKET || process.env.S3_BUCKET_NAME || '';
}

function hasStaticCreds(): boolean {
  return !!(process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);
}

function hasVercelOidc(): boolean {
  return !!process.env.AWS_ROLE_ARN;
}

export function s3Configured() {
  return !!(bucketName() && (hasStaticCreds() || hasVercelOidc()));
}

export function storageMode(): 's3' | 'local' {
  if (s3Configured()) return 's3';
  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(
      500,
      'Object storage is not configured (connect AWS S3 via Vercel Storage or set S3_BUCKET / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY).',
    );
  }
  return 'local';
}

function proxySecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.TOKEN_PEPPER ||
    process.env.S3_SECRET_ACCESS_KEY ||
    process.env.AWS_ROLE_ARN ||
    'funshot-storage-proxy-dev'
  );
}

export function signStorageToken(method: 'GET' | 'PUT', key: string, exp: number, contentType = ''): string {
  return createHmac('sha256', proxySecret())
    .update(`${method}:${key}:${exp}:${contentType}`)
    .digest('base64url');
}

export function verifyStorageToken(
  method: 'GET' | 'PUT',
  key: string,
  expRaw: string | null,
  sig: string | null,
  contentType = '',
): boolean {
  if (!expRaw || !sig) return false;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = signStorageToken(method, key, exp, contentType);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

let s3Promise: Promise<any> | null = null;
async function s3() {
  s3Promise ??= (async () => {
    const { S3Client } = await import('@aws-sdk/client-s3');
    if (hasVercelOidc() && !hasStaticCreds()) {
      const { awsCredentialsProvider } = await import('@vercel/oidc-aws-credentials-provider');
      return new S3Client({
        region: process.env.AWS_REGION || process.env.S3_REGION || 'us-east-1',
        credentials: awsCredentialsProvider({ roleArn: process.env.AWS_ROLE_ARN! }),
      });
    }
    return new S3Client({
      region: process.env.S3_REGION || process.env.AWS_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: !!process.env.S3_ENDPOINT,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
    });
  })();
  return s3Promise;
}

export interface PresignedUpload {
  key: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
}

/**
 * Issues a short-lived signed PUT URL.
 * Uses a same-origin HMAC-signed proxy (`/api/storage/...`) in S3 mode so browser uploads
 * never fail due to missing S3 bucket CORS policies.
 */
export async function presignUpload(
  key: string,
  contentType: string,
  allowed: readonly string[] = ALLOWED_PHOTO_TYPES,
): Promise<PresignedUpload> {
  assertSafeKey(key);
  if (!allowed.includes(contentType)) throw new ApiError(400, `Unsupported content type: ${contentType}`);
  if (storageMode() === 'local') {
    return { key, uploadUrl: `/api/dev-storage/${key}`, method: 'PUT', headers: { 'Content-Type': contentType } };
  }
  const exp = Math.floor(Date.now() / 1000) + 300;
  const sig = signStorageToken('PUT', key, exp, contentType);
  return {
    key,
    uploadUrl: `/api/storage/${key}?exp=${exp}&sig=${encodeURIComponent(sig)}`,
    method: 'PUT',
    headers: { 'Content-Type': contentType },
  };
}

/**
 * Issues a read URL for an object.
 * Uses same-origin signed GET (`/api/storage/...`) when no public CDN base URL is configured
 * so HTML5 <canvas> never encounters cross-origin tainting or S3 CORS rejections.
 */
export async function readUrl(key: string, opts: { publicAsset?: boolean } = {}): Promise<string> {
  assertSafeKey(key);
  if (storageMode() === 'local') return `/api/dev-storage/${key}`;
  if (opts.publicAsset && process.env.S3_PUBLIC_BASE_URL) {
    return `${process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;
  }
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const sig = signStorageToken('GET', key, exp);
  return `/api/storage/${key}?exp=${exp}&sig=${encodeURIComponent(sig)}`;
}

export async function putS3Object(key: string, body: Buffer, contentType: string): Promise<void> {
  assertSafeKey(key);
  const { PutObjectCommand } = await import('@aws-sdk/client-s3');
  await (await s3()).send(
    new PutObjectCommand({
      Bucket: bucketName(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function getS3Object(key: string): Promise<{ data: Uint8Array; contentType: string }> {
  assertSafeKey(key);
  const { GetObjectCommand } = await import('@aws-sdk/client-s3');
  const res = await (await s3()).send(
    new GetObjectCommand({
      Bucket: bucketName(),
      Key: key,
    }),
  );
  if (!res.Body) throw new ApiError(404, 'Object not found');
  const bytes: Uint8Array = await res.Body.transformToByteArray();
  const fallback = key.endsWith('.png') ? 'image/png' : key.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  return { data: bytes, contentType: res.ContentType || fallback };
}

export async function deleteObjects(keys: string[]): Promise<void> {
  const safe = keys.filter((k) => KEY_RE.test(k) && !k.includes('..'));
  if (!safe.length) return;
  if (!s3Configured()) {
    await Promise.all(safe.map((k) => fs.rm(path.join(LOCAL_ROOT, k), { force: true })));
    return;
  }
  const { DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
  for (let i = 0; i < safe.length; i += 900) {
    await (await s3()).send(
      new DeleteObjectsCommand({
        Bucket: bucketName(),
        Delete: { Objects: safe.slice(i, i + 900).map((Key) => ({ Key })), Quiet: true },
      }),
    );
  }
}
