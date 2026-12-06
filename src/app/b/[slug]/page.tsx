import type { Metadata } from 'next';
import { PartnerBooth } from '@/components/PartnerBooth';

export const metadata: Metadata = {
  title: 'Match the Poses — Fun Shot',
  description: 'Join your friend on Fun Shot, match their 4 poses side-by-side, and export your dual photo strip.',
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PartnerBooth slug={slug} />;
}
