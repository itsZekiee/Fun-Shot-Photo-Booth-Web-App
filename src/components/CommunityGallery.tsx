import Link from 'next/link';
import { BUILTIN_THEME_LIST } from '@/lib/frames/themes';
import type { GalleryItem } from '@/lib/server/booth';
import { SampleStrip } from './StripCanvas';

export function CommunityGallery({ items, cap }: { items: GalleryItem[]; cap: number }) {
  const slots = Array.from({ length: cap }, (_, i) => items[i] ?? null);
  const real = items.length;
  return (
    <section id="gallery" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 md:px-10">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">curated community gallery</p>
          <h2 className="mt-3 font-display text-4xl font-semibold md:text-5xl">Captured Together</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/65">
            Completed dual-column strips shared by friends who explicitly opted in after their session.
            {real === 0 && ' The previews below are sample strips until the first duo opts in.'}
          </p>
        </div>
        <Link href="/gallery" className="ghost-btn shrink-0 px-7 py-3.5">
          View Community Gallery →
        </Link>
      </div>

      <ul className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {slots.map((item, i) => (
          <li key={item?.id ?? `ph-${i}`} className="group">
            <div className="grid place-items-center rounded-3xl border border-hairline bg-white px-8 py-10 shadow-card transition duration-300 group-hover:-translate-y-1 group-hover:border-ink/30">
              <div
                className="w-[170px] overflow-hidden rounded-[4px] border border-hairline shadow-soft transition duration-300 group-hover:rotate-0 sm:w-[190px]"
                style={{ transform: `rotate(${i % 2 ? 2 : -2}deg)` }}
              >
                {item ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={`Community dual-column photo strip${item.displayName ? ` by ${item.displayName}` : ''}`}
                    crossOrigin="anonymous"
                    loading="lazy"
                    width={1200}
                    height={3200}
                    className="block h-auto w-full"
                  />
                ) : (
                  <SampleStrip themeId={BUILTIN_THEME_LIST[i % BUILTIN_THEME_LIST.length].id} scale={0.2} />
                )}
              </div>
            </div>
            <p className="mt-3.5 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-ink/55">
              {item ? (item.displayName ? `@${item.displayName.replace(/^@/, '')}` : 'a funshot duo') : 'sample · yours could be here'}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-12 text-center">
        <Link
          href="/gallery"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-ink underline underline-offset-8 transition hover:text-pop"
        >
          Browse all user strips in the Community Gallery →
        </Link>
      </div>
    </section>
  );
}
