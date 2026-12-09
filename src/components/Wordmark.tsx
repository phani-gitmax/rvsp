import Image from "next/image";
import { eventConfig } from "@/config/event";

/** DEEP Trust logo, or a text wordmark when no logo file is configured. */
export function Wordmark({
  variant = "light",
  className = "",
  priority = false,
}: {
  variant?: "light" | "dark";
  className?: string;
  priority?: boolean;
}) {
  const { shortName, fullName, logo } = eventConfig.organisation;
  const src = variant === "dark" ? logo.srcOnDark : logo.src;

  if (src) {
    const [width, height] =
      variant === "dark" ? [logo.darkWidth, logo.darkHeight] : [logo.width, logo.height];
    return (
      <Image
        src={src}
        alt={logo.alt}
        width={width}
        height={height}
        priority={priority}
        sizes="(min-width: 640px) 320px, 240px"
        className={`h-auto ${className}`}
      />
    );
  }

  return (
    <div className={className}>
      <p className="font-display text-2xl font-semibold tracking-[0.3em] uppercase">{shortName}</p>
      <p className="text-[0.68rem] tracking-[0.1em] uppercase">{fullName}</p>
    </div>
  );
}
