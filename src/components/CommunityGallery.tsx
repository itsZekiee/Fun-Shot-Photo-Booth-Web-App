import Link from 'next/link';
import { BUILTIN_THEME_LIST } from '@/lib/frames/themes';
import type { GalleryItem } from '@/lib/server/booth';
import { SampleStrip } from './StripCanvas';

export function CommunityGallery({ items, cap }: { items: GalleryItem[]; cap: number }) {
  const slots = Array.from({ length: cap }, (_, i) => items[i] ?? null);
  const real = items.length;

  return (
    <section id="gallery" className="scroll-mt-20 border-y border-hairline bg-mist py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-5 md:px-10">
        {/* Fiji centered header */}
        <div className="mx-auto max-w-xl text-center">
          <p className="eyebrow">Shared by Duos</p>
          <h2 className="mt-2.5 font-sans text-lg font-normal uppercase tracking-[0.28em] text-ink sm:text-xl">
            Community Gallery
          </h2>
          <p className="mt-4 text-xs leading-[1.9] text-taupe sm:text-[13px]">
            Completed dual-column strips shared by friends who explicitly opted in after their session.
            {real === 0 && ' The frames below are sample strips until the first duo opts in.'}
          </p>
        </div>

        {/* Clean crisp museum grid */}
        <ul className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((item, i) => {
            const sampleTheme = BUILTIN_THEME_LIST[i % BUILTIN_THEME_LIST.length];
            return (
              <li key={item?.id ?? `ph-${i}`} className="group">
                <Link
                  href={item ? '/gallery' : `/booth?frame=${sampleTheme.id}`}
                  className="block border border-hairline bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-fiji/50 hover:shadow-card"
                >
                  <div className="grid place-items-center bg-mist px-6 py-7">
                    <div className="w-[156px] overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.02] sm:w-[168px]">
                      {item ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.url}
                          alt={`Community photo strip${item.displayName ? ` by ${item.displayName}` : ''}`}
                          crossOrigin="anonymous"
                          loading="lazy"
                          className="block h-auto w-full object-contain"
                        />
                      ) : (
                        <SampleStrip themeId={sampleTheme.id} scale={0.2} />
                      )}
                    </div>
                  </div>
                  <div className="mt-4 text-center">
                    <p className="font-sans text-[10px] font-medium uppercase tracking-[0.24em] text-ink">
                      {item
                        ? item.displayName
                          ? `@${item.displayName.replace(/^@/, '')}`
                          : 'A Funshot Duo'
                        : sampleTheme.name}
                    </p>
                    <p className="mt-1 text-[11px] text-taupe">
                      {item ? 'Opted-in strip' : 'Sample · click to shoot'}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-12 text-center">
          <Link href="/gallery" className="fiji-outline-btn bg-white">
            View Full Gallery
          </Link>
        </div>
      </div>
    </section>
  );
}
