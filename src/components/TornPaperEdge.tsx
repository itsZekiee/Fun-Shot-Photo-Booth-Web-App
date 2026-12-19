export function TornPaperEdge({
  fill = '#ECE7E0',
  flip = false,
  className = '',
}: {
  fill?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <svg
        viewBox="0 0 1440 44"
        preserveAspectRatio="none"
        className="block h-5 w-full sm:h-7 md:h-9"
      >
        <path
          fill={fill}
          d="M0,26 L22,22 L41,29 L63,18 L86,25 L108,16 L132,24 L154,19 L179,28 L202,15 L228,23 L252,17 L276,27 L303,18 L328,26 L355,14 L382,25 L408,19 L435,29 L462,16 L488,24 L516,18 L543,27 L571,15 L598,23 L626,18 L654,28 L681,16 L709,25 L736,17 L764,26 L792,15 L819,24 L847,19 L875,29 L902,16 L930,25 L958,18 L985,27 L1013,15 L1041,24 L1068,17 L1096,26 L1124,18 L1151,28 L1179,15 L1207,23 L1234,19 L1262,27 L1290,16 L1317,25 L1345,17 L1373,26 L1400,19 L1424,25 L1440,21 L1440,44 L0,44 Z"
        />
      </svg>
    </div>
  );
}
