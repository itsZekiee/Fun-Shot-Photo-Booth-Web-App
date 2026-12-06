import { NextRequest, NextResponse } from 'next/server';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

type Handler<C> = (req: NextRequest, ctx: C) => Promise<Response>;

/** Wraps a route handler so thrown ApiErrors become clean JSON responses. */
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
      }
      console.error('[api]', e);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function readJson<T = Record<string, unknown>>(req: NextRequest): Promise<T> {
  try {
    const body = await req.json();
    if (body && typeof body === 'object') return body as T;
  } catch {
    /* fallthrough */
  }
  throw new ApiError(400, 'Invalid JSON body');
}

export const p1Token = (req: NextRequest) => req.headers.get('x-p1-token');

/** Rejects obvious bot submissions that populate hidden honeypot fields. */
export function assertNotBot(body: Record<string, unknown>) {
  const trap = body.website ?? body._hp;
  if (typeof trap === 'string' && trap.trim().length > 0) {
    throw new ApiError(400, 'Request rejected by spam filter.', 'SPAM_DETECTED');
  }
}

// Per-instance sliding-window rate limiter (pair with Vercel WAF / Upstash for multi-region scale).
const hits: Map<string, number[]> = ((globalThis as any).__funshotHits ??= new Map());
export function rateLimit(req: NextRequest, bucket: string, limit: number, windowMs: number) {
  const effectiveLimit = process.env.NODE_ENV === 'production' ? limit : Math.max(limit * 5, 100);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  const k = `${bucket}:${ip}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const arr = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= effectiveLimit) throw new ApiError(429, 'Too many requests, please wait a moment and try again.');
  arr.push(now);
  hits.set(k, arr);
}
