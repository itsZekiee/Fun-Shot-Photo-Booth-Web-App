import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError, route } from '@/lib/server/http';
import { ALLOWED_IMAGE_TYPES, LOCAL_ROOT, MAX_UPLOAD_BYTES, assertSafeKey, s3Configured } from '@/lib/server/storage';

export const dynamic = 'force-dynamic';

/** Local-dev stand-in for S3/R2 (disabled in production or when S3 is configured). */
type Ctx = { params: Promise<{ key: string[] }> };

function resolve(parts: string[]) {
  if (process.env.NODE_ENV === 'production' || s3Configured()) throw new ApiError(404, 'Not found');
  const key = parts.join('/');
  assertSafeKey(key);
  const file = path.join(LOCAL_ROOT, key);
  if (!file.startsWith(LOCAL_ROOT + path.sep)) throw new ApiError(400, 'Bad key');
  return file;
}

export const PUT = route<Ctx>(async (req, { params }) => {
  const file = resolve((await params).key);
  const type = req.headers.get('content-type') ?? '';
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(type)) throw new ApiError(400, 'Unsupported content type');
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX_UPLOAD_BYTES) throw new ApiError(413, 'Upload exceeds 8 MB limit');
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buf);
  return NextResponse.json({ ok: true });
});

export const GET = route<Ctx>(async (_req, { params }) => {
  const file = resolve((await params).key);
  try {
    const data = await fs.readFile(file);
    const contentType = file.endsWith('.png')
      ? 'image/png'
      : file.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, must-revalidate',
        'Access-Control-Allow-Origin': '*',
        'Cross-Origin-Resource-Policy': 'same-origin',
      },
    });
  } catch {
    throw new ApiError(404, 'Not found');
  }
});
