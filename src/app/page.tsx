import { Hero } from '@/components/Hero';
import { FrameStudioShowcase } from '@/components/FrameStudioShowcase';
import { HowItWorks } from '@/components/HowItWorks';
import { CommunityGallery } from '@/components/CommunityGallery';
import { galleryCap, listGallery, type GalleryItem } from '@/lib/server/booth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  let items: GalleryItem[] = [];
  try {
    items = await listGallery();
  } catch (e) {
    console.error('[gallery] unavailable, showing samples', e);
  }
  return (
    <>
      <Hero />
      <FrameStudioShowcase />
      <HowItWorks />
      <CommunityGallery items={items} cap={galleryCap()} />
    </>
  );
}
