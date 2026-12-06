import type { MetadataRoute } from 'next';
import { resolveServerOrigin } from '@/lib/inviteUrl';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = resolveServerOrigin();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/gallery`, lastModified: now, changeFrequency: 'hourly', priority: 0.8 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];
}
