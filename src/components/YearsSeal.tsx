/** Scalloped "12 YEARS" seal from the printed invitation. Decorative. */

const SCALLOPS = 28;

function scallopPath(cx: number, cy: number, r: number, depth: number) {
  const points: string[] = [];
  for (let i = 0; i <= SCALLOPS * 2; i++) {
    const angle = (Math.PI * i) / SCALLOPS;
    const radius = i % 2 === 0 ? r : r - depth;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return `M${points.join(" L")}Z`;
}

const OUTER = scallopPath(60, 60, 56, 2.6);

export function YearsSeal({ years = 12, className = "" }: { years?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" role="img" aria-label={`${years} years`}>
      <path d={OUTER} fill="none" stroke="var(--color-navy)" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="60" cy="60" r="47" fill="none" stroke="var(--color-navy)" strokeWidth="0.6" opacity="0.5" />
      <path d="M50 30h20M50 92h20" stroke="var(--color-orange)" strokeWidth="1.6" />
      <text
        x="60"
        y="67"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-display)" }}
        fontSize="36"
        fontWeight="500"
        fill="var(--color-navy)"
      >
        {years}
      </text>
      <text
        x="60"
        y="83"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-display)" }}
        fontSize="11.5"
        fontWeight="600"
        letterSpacing="2.2"
        fill="var(--color-navy)"
      >
        YEARS
      </text>
    </svg>
  );
}
