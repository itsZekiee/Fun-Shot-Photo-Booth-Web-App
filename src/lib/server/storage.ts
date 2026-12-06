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

/** Pre-signed PUT: the browser uploads straight to S3/R2, never through a serverless function body. */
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
  const { PutObjectCommand } = await import('@aws-sdk/client-s3');
  const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
  const uploadUrl = await getSignedUrl(
    await s3(),
    new PutObjectCommand({ Bucket: bucketName(), Key: key, ContentType: contentType }),
    { expiresIn: 300 },
  );
  return { key, uploadUrl, method: 'PUT', headers: { 'Content-Type': contentType } };
}

/** Raw captures & custom frames => short-lived signed GET. Public gallery composites => stable public URL when configured. */
export async function readUrl(key: string, opts: { publicAsset?: boolean } = {}): Promise<string> {
  assertSafeKey(key);
  if (storageMode() === 'local') return `/api/dev-storage/${key}`;
  if (opts.publicAsset && process.env.S3_PUBLIC_BASE_URL) {
    return `${process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;
  }
  const { GetObjectCommand } = await import('@aws-sdk/client-s3');
  const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
  return getSignedUrl(await s3(), new GetObjectCommand({ Bucket: bucketName(), Key: key }), {
    expiresIn: 3600,
  });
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
