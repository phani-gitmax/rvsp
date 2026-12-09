/**
 * Single source of truth for every event detail shown on the site,
 * in sharing metadata, in the social preview image and in RSVP messages.
 *
 * Details that have not been confirmed yet are `null`. The site leaves
 * them out until they are filled in here. Do not guess them.
 */

export const eventConfig = {
  slug: "elevate-2026",

  organisation: {
    shortName: "DEEP Trust",
    fullName: "Disease Eradication through Education and Prevention Trust",
    /**
     * Official logos in /public/brand. `src` is used on light backgrounds,
     * `srcOnDark` in the navy footer. Set `src` to null to show a text wordmark.
     */
    logo: {
      src: "/brand/deep-logo.png" as string | null,
      srcOnDark: "/brand/deep-logo-white.png" as string | null,
      alt: "DEEP — Disease Eradication through Education and Prevention Trust",
      width: 1030,
      height: 305,
      darkWidth: 344,
      darkHeight: 102,
    },
  },

  name: "DEEP ELEVATE 2026",
  /** Sentence-case form used inside running text. */
  nameInText: "DEEP Elevate 2026",
  tagline: "Then. Now. Always.",
  anniversaryMessage:
    "Join us as we celebrate 12 years of transforming lives together.",

  date: {
    /** ISO date (YYYY-MM-DD) of the event, local to `timezone`. */
    iso: "2026-12-19",
    display: "Saturday, 19 December 2026",
    short: "19 December 2026",
    /** Used in the RSVP confirmation: "...welcoming you on 19 December." */
    dayMonth: "19 December",
  },

  time: {
    /** 24-hour start time, local to `timezone`. */
    start24h: "18:00",
    display: "6:00 pm onwards",
    /** Finish time has not been confirmed. Leave null until it is. */
    finishDisplay: null as string | null,
  },

  timezone: {
    iana: "Asia/Kolkata",
    label: "IST",
  },

  venue: {
    name: "Hotel Daspalla",
    city: "Hyderabad",
    /** Street address, not yet confirmed. */
    address: null as string | null,
    /** Hall or floor, not yet confirmed. */
    hall: null as string | null,
    /**
     * A verified Google Maps pin URL. Until one is set, "Get directions"
     * uses a Google Maps search for `mapsSearchQuery`.
     */
    mapsPinUrl: "https://maps.app.goo.gl/tRrTLB1LzLf3SZF67" as string | null,
    mapsSearchQuery: "Hotel Daspalla Hyderabad",
  },

  rsvp: {
    /** RSVP deadline, not yet confirmed. Shown only when set. */
    deadlineDisplay: null as string | null,
    /** Largest party one RSVP can register (a sanity limit, not capacity). */
    maxGuestsPerRsvp: 20,
    /**
     * Optional overall attendance limit, read from the server-only
     * RSVP_MAX_TOTAL_GUESTS environment variable. No limit when unset.
     */
  },

  contact: {
    name: "Phani",
    phoneDisplay: "+91 8169161478",
    phoneHref: "tel:+918169161478",
    whatsappHref: "https://wa.me/918169161478",
  },

  evening: {
    heading: "Twelve years of impact. One evening to honour it.",
    intro:
      "Every life DEEP Trust has touched began with someone who chose to believe in the work. DEEP ELEVATE 2026 brings together the donors, supporters, business leaders and professionals who made those twelve years possible, to celebrate what we have achieved together and to look ahead to what comes next.",
    highlights: [
      {
        title: "Witness the journey",
        body: "Through a series of films, see the moments and milestones that twelve years of your support has made possible.",
      },
      {
        title: "Take the story home",
        body: "Newsletters and booklets on every table capture the work in detail, to read, keep and share.",
      },
      {
        title: "Shape the next chapter",
        body: "If you are moved to give, donation forms will be at your table. Every contribution carries the work further.",
      },
    ],
    closing: "Your presence is part of the story.",
  },

  /** Organisation website, linked from the footer. */
  website: {
    url: "https://www.deepindia.org",
    display: "www.deepindia.org",
  },

  seo: {
    title: "DEEP Elevate 2026 | Invitation & RSVP",
    description:
      "Join DEEP Trust as we celebrate 12 years of transforming lives together. 19 December 2026, 6:00 pm onwards, Hotel Daspalla, Hyderabad. Confirm your attendance.",
    ogImageAlt:
      "DEEP ELEVATE 2026 — 19 December 2026, 6:00 pm onwards, Hotel Daspalla, Hyderabad",
  },
} as const;

export type EventConfig = typeof eventConfig;

/** Directions link: the verified pin when configured, else a Maps search. */
export function getDirectionsUrl(config: EventConfig = eventConfig): string {
  if (config.venue.mapsPinUrl) return config.venue.mapsPinUrl;
  const query = encodeURIComponent(config.venue.mapsSearchQuery);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** "Hotel Daspalla, Hyderabad", with hall and address when configured. */
export function getVenueLines(config: EventConfig = eventConfig): string[] {
  const lines: string[] = [];
  if (config.venue.hall) lines.push(config.venue.hall);
  lines.push(`${config.venue.name}, ${config.venue.city}`);
  if (config.venue.address) lines.push(config.venue.address);
  return lines;
}

/** "6:00 pm onwards IST", or "6:00 pm – 10:00 pm IST" when a finish time is set. */
export function getTimeDisplay(config: EventConfig = eventConfig): string {
  const { time, timezone } = config;
  if (time.finishDisplay) {
    const start = time.display.replace(/\s*onwards$/i, "");
    return `${start} – ${time.finishDisplay} ${timezone.label}`;
  }
  return `${time.display} ${timezone.label}`;
}

/** Absolute site origin for sharing metadata. */
export function getSiteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}
