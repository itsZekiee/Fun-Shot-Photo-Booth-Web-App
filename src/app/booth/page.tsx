import { BoothStart } from '@/components/BoothStart';
import { THEME_IDS } from '@/lib/ids';

export const metadata = { title: 'Start a booth — Fun Shot' };

export default async function BoothPage({ searchParams }: { searchParams: Promise<{ frame?: string }> }) {
  const { frame } = await searchParams;
  const initial = (THEME_IDS as readonly string[]).includes(frame ?? '') ? frame! : 'torn_paper_bw';
  return <BoothStart initialFrame={initial} />;
}
