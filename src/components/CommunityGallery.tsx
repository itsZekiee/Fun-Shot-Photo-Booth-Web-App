import Link from 'next/link';
import { BUILTIN_THEME_LIST } from '@/lib/frames/themes';
import type { GalleryItem } from '@/lib/server/booth';
import { SampleStrip } from './StripCanvas';
import { TornPaperEdge } from './TornPaperEdge';

const ROTATION_CLASSES = [
  '-rotate-[2.5deg]',
  'rotate-[1.8deg]',
  '-rotate-[1.2deg]',
  'rotate-[2.2deg]',
  '-rotate-[1.8deg]',
  'rotate-[1.4deg]',
];

const TAPE_CLASSES = ['tape-coral', 'tape-gold', 'tape-cobalt', 'tape-teal', 'tape-coral', 'tape-gold'];

export function CommunityGallery({ items, cap }: { items: GalleryItem[]; cap: number }) {
  const slots = Array.from({ length: cap }, (_, i) => items[i] ?? null);
  const real = items.length;

  return (
    <section
      id="gallery"
      className="relative scroll-mt-20 bg-gradient-to-b from-[#FDECE4] via-[#FCE6EC] to-[#FDECE4]"
    >
      {/* Torn paper rip from crisp ivory FeatureHighlights into warm sunlit peach-rose wall */}
      <TornPaperEdge fill="#FFFDF8" flip />

      <div className="mx-auto max-w-7xl px-5 pt-14 pb-20 md:px-10 md:pt-20 md:pb-28">
        <div className="mx-auto max-w-xl text-center">
          <p className="font-script text-3xl text-pop sm:text-4xl">pinned by real duos</p>
          <h2 className="mt-1 font-display text-4xl font-semibold text-ink sm:text-5xl">
            Captured <em className="font-normal text-pop">Together</em>
          </h2>
          <p className="mx-auto mt-3.5 max-w-md text-sm leading-relaxed text-ink/70">
            Completed dual-column strips shared by friends who explicitly opted in after their session.
            {real === 0 && ' The Polaroids below are studio samples until the first duo opts in.'}
          </p>
        </div>

        {/* Colorful washi-taped Polaroid gallery wall */}
        <ul className="mt-14 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((item, i) => {
            const sampleTheme = BUILTIN_THEME_LIST[i % BUILTIN_THEME_LIST.length];
            const rotClass = ROTATION_CLASSES[i % ROTATION_CLASSES.length];
            const tapeTone = TAPE_CLASSES[i % TAPE_CLASSES.length];
            return (
              <li key={item?.id ?? `ph-${i}`} className="group flex justify-center">
                <Link
                  href={item ? '/gallery' : `/booth?frame=${sampleTheme.id}`}
                  className={`polaroid block w-full max-w-[274px] p-3.5 pb-6 ${rotClass} hover:z-20 hover:rotate-0 hover:-translate-y-2.5 hover:shadow-elevated`}
                >
                  <span
                    aria-hidden
                    className={`washi-tape ${tapeTone} ${i % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}
                  />
                  <div className="grid place-items-center bg-gradient-to-br from-[#FFFDF9] to-[#F5EFE6] px-5 py-6">
                    <div className="w-[156px] overflow-hidden shadow-card transition duration-300 group-hover:scale-[1.03] sm:w-[170px]">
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
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink">
                      {item
                        ? item.displayName
                          ? `@${item.displayName.replace(/^@/, '')}`
                          : 'A FUNSHOT DUO'
                        : sampleTheme.name}
                    </p>
                    <p className="mt-1 font-script text-lg text-pop">
                      {item ? 'shared with love' : 'sample · shoot this theme'}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-16 text-center">
          <Link href="/gallery" className="editorial-btn px-9 py-4">
            Browse Community Gallery
            <span aria-hidden>→</span>
          </Link>
        </div>
      </div>

      {/* Torn paper rip into crisp ivory FAQ */}
      <TornPaperEdge fill="#FFFDF8" />
    </section>
  );
}
