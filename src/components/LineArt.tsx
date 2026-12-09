/**
 * Flowing bundles of fine lines, echoing the printed invitation.
 * Purely decorative: hidden from assistive technology.
 */

const NAVY_BUNDLE = Array.from({ length: 6 }, (_, i) => i * 9);
const ORANGE_BUNDLE = Array.from({ length: 6 }, (_, i) => i * 9);

function navyPath(d: number) {
  return `M${250 + d} -10 V170 C${250 + d} 330 ${70 + d} 300 ${70 + d} 470 S${250 + d} 640 ${250 + d} 790 V1010`;
}

function orangePath(d: number) {
  return `M${130 + d} -10 V90 C${130 + d} 230 ${270 + d} 250 ${270 + d} 400 S${100 + d} 600 ${100 + d} 760 S${230 + d} 900 ${230 + d} 1010`;
}

export function LineArt({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`line-art ${className}`}
      viewBox="0 0 360 1000"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="var(--color-orange)" strokeWidth="1.3" opacity="0.8">
        {ORANGE_BUNDLE.map((d, i) => (
          <path
            key={`o${d}`}
            d={orangePath(d)}
            pathLength={1}
            className="motion-safe:animate-draw"
            style={{ animationDelay: `${200 + i * 70}ms` }}
          />
        ))}
      </g>
      <g stroke="var(--color-navy)" strokeWidth="1.3" opacity="0.7">
        {NAVY_BUNDLE.map((d, i) => (
          <path
            key={`n${d}`}
            d={navyPath(d)}
            pathLength={1}
            className="motion-safe:animate-draw"
            style={{ animationDelay: `${i * 70}ms` }}
          />
        ))}
      </g>
    </svg>
  );
}
