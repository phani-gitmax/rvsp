/** Thin gold rule with a small orange diamond: a quiet decorative divider. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="160"
      height="14"
      viewBox="0 0 160 14"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 7h66M94 7h66" stroke="var(--color-gold)" strokeWidth="1" />
      <path d="M72 7h4M84 7h4" stroke="var(--color-gold)" strokeWidth="1" />
      <path d="M80 1.5 85.5 7 80 12.5 74.5 7Z" fill="var(--color-orange)" />
      <circle cx="80" cy="7" r="1.4" fill="var(--color-ivory)" />
    </svg>
  );
}
