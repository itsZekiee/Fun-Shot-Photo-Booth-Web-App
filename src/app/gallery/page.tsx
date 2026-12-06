import type { Metadata } from 'next';
import { GalleryCollection } from '@/components/GalleryCollection';
import { listAllGallery, type GalleryItem } from '@/lib/server/booth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Community Gallery — Fun Shot',
  description:
    'Explore the full collection of dual-column 4-frame photo strips shared by Fun Shot friends and long-distance duos.',
};

export default async function GalleryPage() {
  let items: GalleryItem[] = [];
  try {
    items = await listAllGallery();
  } catch (e) {
    console.error('[gallery-page] unavailable', e);
  }
  return <GalleryCollection items={items} />;
}
