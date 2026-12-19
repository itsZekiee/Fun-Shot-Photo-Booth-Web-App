import { Hero } from '@/components/Hero';
import { HowItWorks } from '@/components/HowItWorks';
import { StudioOverviewMosaic } from '@/components/StudioOverviewMosaic';
import { FrameStudioShowcase } from '@/components/FrameStudioShowcase';
import { FeatureHighlights } from '@/components/FeatureHighlights';
import { CommunityGallery } from '@/components/CommunityGallery';
import { FaqSection } from '@/components/FaqSection';
import { ClosingCta } from '@/components/ClosingCta';
import { galleryCap, listGallery, type GalleryItem } from '@/lib/server/booth';
import { listFrameTemplates } from '@/lib/server/admin';
import type { DynamicFrameTemplate } from '@/lib/ids';

export const dynamic = 'force-dynamic';

export default async function Home() {
  let items: GalleryItem[] = [];
  let dynamicTemplates: DynamicFrameTemplate[] = [];
  try {
    [items, dynamicTemplates] = await Promise.all([listGallery(), listFrameTemplates(false)]);
  } catch (e) {
    console.error('[home] data load degraded, falling back to defaults', e);
  }
  return (
    <>
      <Hero />
      <HowItWorks />
      <StudioOverviewMosaic />
      <FrameStudioShowcase dynamicTemplates={dynamicTemplates} />
      <FeatureHighlights />
      <CommunityGallery items={items} cap={galleryCap()} />
      <FaqSection />
      <ClosingCta />
    </>
  );
}
