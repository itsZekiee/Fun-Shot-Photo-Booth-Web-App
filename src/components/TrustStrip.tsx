const PILLARS = [
  {
    label: '100% Free · No Login',
    detail: 'Open your camera and shoot in seconds—no accounts or paywalls.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    label: 'Private by Default',
    detail: 'Sessions stay locked behind your private /b/ invite link; gallery is opt-in only.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <rect x="4" y="11" width="16" height="10" rx="2.5" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    ),
  },
  {
    label: '48-Hour Auto-Delete',
    detail: 'Raw captures and custom uploads purge automatically after 48 hours.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    label: 'PNG · JPG · MP4 + Music',
    detail: 'High-res strips and video reels rendered directly inside your browser.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M10 9.5l5 2.5-5 2.5v-5z" />
      </svg>
    ),
  },
];

export function TrustStrip() {
  return (
    <section aria-label="Privacy and quick facts" className="border-b border-hairline bg-blush/45">
      <div className="mx-auto max-w-7xl px-5 py-7 md:px-10 md:py-8">
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-hairline">
          {PILLARS.map((item) => (
            <li key={item.label} className="flex items-start gap-3.5 lg:px-6 lg:first:pl-0 lg:last:pr-0">
              <span
                aria-hidden
                className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-hairline bg-white text-ink shadow-card"
              >
                {item.icon}
              </span>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-ink">{item.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
