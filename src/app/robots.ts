import type { MetadataRoute } from 'next';
import { resolveServerOrigin } from '@/lib/inviteUrl';

export default function robots(): MetadataRoute.Robots {
  const base = resolveServerOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/gallery', '/privacy', '/terms'],
        disallow: ['/api/', '/booth/', '/b/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
