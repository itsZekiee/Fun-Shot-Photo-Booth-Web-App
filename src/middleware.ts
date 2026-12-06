import { NextRequest, NextResponse } from 'next/server';

const LOCAL_RE = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

function isStealthAdminPath(pathname: string): boolean {
  return (
    pathname === '/studio-vault' ||
    pathname.startsWith('/studio-vault/') ||
    pathname === '/api/admin' ||
    pathname.startsWith('/api/admin/')
  );
}

/**
 * Enforces HTTPS in production deployments (Vercel / reverse proxy) and attaches strict
 * noindex + no-store headers to all stealth admin paths.
 */
export function middleware(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    const host = req.headers.get('host') ?? '';
    const proto = req.headers.get('x-forwarded-proto');
    if (proto === 'http' && !LOCAL_RE.test(host)) {
      const httpsUrl = req.nextUrl.clone();
      httpsUrl.protocol = 'https:';
      return NextResponse.redirect(httpsUrl, 308);
    }
  }

  const res = NextResponse.next();
  if (isStealthAdminPath(req.nextUrl.pathname)) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.headers.set('Cache-Control', 'no-store, private');
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|ffmpeg/|music/|samples/).*)'],
};
