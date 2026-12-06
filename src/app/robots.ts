import type { MetadataRoute } from 'next';
import { resolveServerOrigin } from '@/lib/inviteUrl';

export default function robots(): MetadataRoute.Robots {
  const base = resolveServerOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/gallery', '/privacy', '/terms'],
        disallow: ['/api/', '/api/admin/', '/booth/', '/b/', '/studio-vault', '/studio-vault/', '/ops-panel', '/ops-panel/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
