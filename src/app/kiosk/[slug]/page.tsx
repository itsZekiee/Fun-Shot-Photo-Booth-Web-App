import Link from 'next/link';
import { KioskBooth } from '@/components/KioskBooth';
import { getPublicKioskConfig, isBusinessModeEnabled } from '@/lib/server/business';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Kiosk — Fun Shot',
  robots: { index: false, follow: false },
};

export default async function KioskPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kiosk = isBusinessModeEnabled() ? await getPublicKioskConfig(slug) : null;

  if (!kiosk) {
    return (
      <section className="mx-auto max-w-lg px-5 py-28 text-center">
        <p className="eyebrow text-fiji">Kiosk Unavailable</p>
        <h1 className="mt-3 font-sans text-2xl font-normal uppercase tracking-[0.22em] text-ink">
          Booth Not Found
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-taupe">
          This venue kiosk link does not exist or is currently inactive.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/booth" className="fiji-btn">
            Open Personal Booth
          </Link>
          <Link href="/business/signup" className="fiji-outline-btn">
            Create a Venue Kiosk
          </Link>
        </div>
      </section>
    );
  }

  return <KioskBooth kiosk={kiosk} />;
}
