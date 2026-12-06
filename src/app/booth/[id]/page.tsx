import type { Metadata } from 'next';
import { HostBooth } from '@/components/HostBooth';

export const metadata: Metadata = {
  title: 'Your Booth — Fun Shot',
  description: 'Capture your left column (L1–L4), customize your dual strip, and invite your friend on Fun Shot.',
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HostBooth id={id} />;
}
