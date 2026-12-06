import { NextRequest, NextResponse } from 'next/server';
import { ApiError, route } from '@/lib/server/http';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  assertSafeKey,
  getS3Object,
  putS3Object,
  s3Configured,
  verifyStorageToken,
} from '@/lib/server/storage';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ key: string[] }> };

/** Same-origin HMAC-signed S3 upload proxy (avoids S3 bucket CORS errors on browser PUT). */
export const PUT = route<Ctx>(async (req: NextRequest, { params }) => {
  if (!s3Configured()) throw new ApiError(404, 'Not found');
  const key = (await params).key.join('/');
  assertSafeKey(key);

  const contentType = (req.headers.get('content-type') ?? '').split(';')[0].trim();
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(contentType)) {
    throw new ApiError(400, `Unsupported content type: ${contentType}`);
  }

  const exp = req.nextUrl.searchParams.get('exp');
  const sig = req.nextUrl.searchParams.get('sig');
  if (!verifyStorageToken('PUT', key, exp, sig, contentType)) {
    throw new ApiError(403, 'Upload signature expired or invalid.');
  }

  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, 'Upload exceeds 8 MB limit.');
  }

  await putS3Object(key, buf, contentType);
  return NextResponse.json({ ok: true });
});

/** Same-origin HMAC-signed S3 read proxy (keeps HTML5 <canvas> untainted without S3 CORS). */
export const GET = route<Ctx>(async (req: NextRequest, { params }) => {
  if (!s3Configured()) throw new ApiError(404, 'Not found');
  const key = (await params).key.join('/');
  assertSafeKey(key);

  const exp = req.nextUrl.searchParams.get('exp');
  const sig = req.nextUrl.searchParams.get('sig');
  if (!verifyStorageToken('GET', key, exp, sig)) {
    throw new ApiError(403, 'Image link expired or invalid.');
  }

  try {
    const { data, contentType } = await getS3Object(key);
    const isPublicAsset = key.startsWith('gallery/') || key.startsWith('frames/templates/');
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': isPublicAsset ? 'public, max-age=3600' : 'private, max-age=3000',
        'Cross-Origin-Resource-Policy': 'same-origin',
      },
    });
  } catch (e: any) {
    if (e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) {
      throw new ApiError(404, 'Object not found');
    }
    throw e;
  }
});
