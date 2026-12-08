import Image from "next/image";
import { eventConfig } from "@/config/event";

/**
 * DEEP Trust branding. Shows the official logo when one is configured in
 * src/config/event.ts, otherwise a typographic wordmark.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  const { shortName, fullName, logo } = eventConfig.organisation;

  if (logo.src) {
    return (
      <div className={`flex flex-col items-center gap-2 ${className}`}>
        <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} priority />
        <p className="text-[0.7rem] tracking-[0.12em] text-forest-soft uppercase">{fullName}</p>
      </div>
    );
  }

  const [first, ...rest] = shortName.split(" ");
  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <p className="font-display text-2xl leading-none font-bold tracking-[0.22em] text-forest uppercase sm:text-[1.7rem]">
        <span>{first}</span>
        {rest.length > 0 && (
          <span className="ml-2 font-semibold tracking-[0.14em] text-orange-text normal-case">
            {rest.join(" ")}
          </span>
        )}
      </p>
      <p className="max-w-[22rem] text-center text-[0.68rem] leading-snug tracking-[0.12em] text-forest-soft uppercase">
        {fullName}
      </p>
    </div>
  );
}
