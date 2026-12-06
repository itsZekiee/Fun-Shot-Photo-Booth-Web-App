import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-5 py-24 text-center">
      <p className="eyebrow">404 · funshot</p>
      <h1 className="mt-4 font-display text-5xl font-semibold md:text-6xl">This frame doesn&apos;t exist.</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/65">
        The page or booth link you&apos;re looking for may have moved, expired after its 48-hour auto-cleanup, or been deleted permanently.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link href="/booth" className="pill-btn px-8 py-3.5">
          Start Booth →
        </Link>
        <Link href="/" className="ghost-btn">
          Back Home
        </Link>
        <Link href="/gallery" className="ghost-btn">
          Community Gallery
        </Link>
      </div>
    </section>
  );
}
