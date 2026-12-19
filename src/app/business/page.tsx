import { notFound, redirect } from 'next/navigation';
import { BusinessDashboard } from '@/components/BusinessDashboard';
import { getBusinessStats, getServerBusiness, isBusinessModeEnabled, listBusinessFrames } from '@/lib/server/business';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Business Dashboard — Fun Shot',
  robots: { index: false, follow: false },
};

export default async function BusinessDashboardPage() {
  if (!isBusinessModeEnabled()) notFound();
  const business = await getServerBusiness();
  if (!business) redirect('/business/login');

  const [frames, stats] = await Promise.all([listBusinessFrames(business.id, true), getBusinessStats(business.id)]);
  return <BusinessDashboard initialBusiness={business} initialFrames={frames} initialStats={stats} />;
}
