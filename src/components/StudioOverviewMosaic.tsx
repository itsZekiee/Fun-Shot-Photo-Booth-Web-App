import Link from 'next/link';

interface TileProps {
  href: string;
  image: string;
  alt: string;
  label: string;
  className?: string;
}

function MosaicTile({ href, image, alt, label, className = '' }: TileProps) {
  return (
    <Link
      href={href}
      className={`group relative block overflow-hidden bg-mist ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={alt}
        loading="lazy"
        className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-black/30 transition duration-300 group-hover:bg-black/40"
      />
      <span className="absolute inset-0 flex items-center justify-center px-4 text-center font-display text-lg font-normal tracking-[0.06em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] sm:text-xl">
        {label}
      </span>
    </Link>
  );
}

export function StudioOverviewMosaic() {
  return (
    <section id="overview" className="scroll-mt-20 bg-white px-5 pt-4 pb-20 md:px-10 md:pt-8 md:pb-28">
      <div className="mx-auto max-w-5xl">
        {/* Exact Fiji centered editorial header */}
        <div className="text-center">
          <p className="eyebrow">Featured Links</p>
          <h2 className="mt-2.5 font-sans text-lg font-normal uppercase tracking-[0.28em] text-ink sm:text-xl">
            Studio Overview
          </h2>
        </div>

        {/* Exact Fiji asymmetric 6-tile editorial mosaic */}
        <div className="mt-10 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* Left half: 2 small top + 1 wide bottom */}
          <div className="grid grid-rows-[auto_1fr] gap-3.5">
            <div className="grid grid-cols-2 gap-3.5">
              <MosaicTile
                href="/#frame-studio"
                image="/images/fiji-mosaic-strips.jpg"
                alt="Vintage film camera and freshly printed photo booth strips on pale oak"
                label="Classic Strips"
                className="aspect-[4/3]"
              />
              <MosaicTile
                href="/#studio-prints"
                image="/images/fiji-mosaic-prints.jpg"
                alt="Crisp white-bordered 4R glossy prints beside ceramic espresso cup"
                label="4R Prints"
                className="aspect-[4/3]"
              />
            </div>
            <MosaicTile
              href="/booth"
              image="/images/fiji-mosaic-booth.jpg"
              alt="Black and white editorial portrait of a photographer holding a rangefinder camera"
              label="Start Booth"
              className="aspect-[16/10] md:h-full md:aspect-auto md:min-h-[260px]"
            />
          </div>

          {/* Right half: 1 large tall top + 2 small bottom */}
          <div className="grid grid-rows-[1fr_auto] gap-3.5">
            <MosaicTile
              href="/booth?frame=custom_upload"
              image="/images/fiji-mosaic-custom.jpg"
              alt="Polaroid OneStep2 camera resting on a fan of instant film prints"
              label="Custom Frames"
              className="aspect-[4/3] md:h-full md:aspect-auto md:min-h-[290px]"
            />
            <div className="grid grid-cols-2 gap-3.5">
              <MosaicTile
                href="/#faq"
                image="/images/fiji-mosaic-faq.jpg"
                alt="Classic Polaroid Spirit 600 instant camera in clean studio light"
                label="FAQ"
                className="aspect-[4/3]"
              />
              <MosaicTile
                href="/gallery"
                image="/images/fiji-mosaic-gallery.jpg"
                alt="Minimalist pastel instant film Polaroid print framed on a clean surface"
                label="Gallery"
                className="aspect-[4/3]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
