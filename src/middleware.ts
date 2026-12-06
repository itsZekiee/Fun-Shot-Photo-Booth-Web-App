import { NextRequest, NextResponse } from 'next/server';

const LOCAL_RE = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

/** Enforces HTTPS in production deployments (Vercel / reverse proxy) while leaving localhost dev untouched. */
export function middleware(req: NextRequest) {
  if (process.env.NODE_ENV !== 'production') return NextResponse.next();
  const host = req.headers.get('host') ?? '';
  const proto = req.headers.get('x-forwarded-proto');
  if (proto === 'http' && !LOCAL_RE.test(host)) {
    const httpsUrl = req.nextUrl.clone();
    httpsUrl.protocol = 'https:';
    return NextResponse.redirect(httpsUrl, 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|ffmpeg/|music/|samples/).*)'],
};
