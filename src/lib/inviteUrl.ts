const isLocalHost = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(url);

function enforceHttpsIfProd(origin: string): string {
  const clean = origin.replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production' && !isLocalHost(clean)) {
    return clean.replace(/^http:\/\//i, 'https://');
  }
  return clean;
}

/**
 * Single source of truth for building shareable invite URLs.
 * - Client: always uses window.location.origin (never a hardcoded stale port).
 * - Server: uses process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin (enforcing HTTPS in prod).
 */
export function buildClientInviteUrl(shareSlug: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${enforceHttpsIfProd(window.location.origin)}/b/${shareSlug}`;
  }
  return `/b/${shareSlug}`;
}

export function resolveServerOrigin(requestOrigin?: string | null): string {
  const pub = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (pub && /^https?:\/\//i.test(pub)) return enforceHttpsIfProd(pub);
  if (requestOrigin && /^https?:\/\//i.test(requestOrigin)) return enforceHttpsIfProd(requestOrigin);
  const app = process.env.APP_URL?.trim();
  if (app && /^https?:\/\//i.test(app)) return enforceHttpsIfProd(app);
  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodHost) return `https://${prodHost.replace(/^https?:\/\//i, '').replace(/\/$/, '')}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export function buildServerInviteUrl(shareSlug: string, requestOrigin?: string | null): string {
  return `${resolveServerOrigin(requestOrigin)}/b/${shareSlug}`;
}
