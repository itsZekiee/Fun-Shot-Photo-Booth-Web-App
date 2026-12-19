const PILLARS = [
  {
    num: '01',
    label: '100% Free · No Login',
    detail: 'Open your camera and shoot in seconds—no accounts, paywalls, or watermarks.',
  },
  {
    num: '02',
    label: 'Private by Default',
    detail: 'Sessions stay behind your private /b/ invite link; gallery sharing is explicit opt-in.',
  },
  {
    num: '03',
    label: '48-Hour Auto-Delete',
    detail: 'Raw captures and custom PNG uploads purge automatically after 48 hours.',
  },
  {
    num: '04',
    label: 'PNG · JPG · MP4 + Music',
    detail: 'Print-ready strips and animated video reels rendered directly inside your browser.',
  },
];

export function TrustStrip() {
  return (
    <section aria-label="Privacy and quick facts" className="border-b border-hairline bg-stone">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-10 md:py-10">
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-ink/15">
          {PILLARS.map((item) => (
            <li key={item.label} className="flex items-start gap-3.5 lg:px-7 lg:first:pl-0 lg:last:pr-0">
              <span className="font-display text-lg italic leading-none text-taupe/75 pt-0.5">
                {item.num}
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink">
                  {item.label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/65">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
