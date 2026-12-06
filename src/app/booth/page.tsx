import { BoothStart } from '@/components/BoothStart';
import { THEME_IDS, type DynamicFrameTemplate } from '@/lib/ids';
import { listFrameTemplates } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Start a booth — Fun Shot' };

export default async function BoothPage({ searchParams }: { searchParams: Promise<{ frame?: string }> }) {
  const { frame } = await searchParams;
  let dynamicTemplates: DynamicFrameTemplate[] = [];
  try {
    dynamicTemplates = await listFrameTemplates(false);
  } catch {
    dynamicTemplates = [];
  }
  const validDynamic = dynamicTemplates.some((t) => t.slug === frame);
  const initial = (THEME_IDS as readonly string[]).includes(frame ?? '') || validDynamic ? frame! : 'torn_paper_bw';
  return <BoothStart initialFrame={initial} dynamicTemplates={dynamicTemplates} />;
}
