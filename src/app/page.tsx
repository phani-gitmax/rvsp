import { Ornament } from "@/components/Ornament";
import { RsvpForm } from "@/components/RsvpForm";
import { Wordmark } from "@/components/Wordmark";
import {
  ArrowDownIcon,
  ArrowIcon,
  BookIcon,
  CalendarIcon,
  ChatIcon,
  ClockIcon,
  FilmIcon,
  HeartIcon,
  PhoneIcon,
  PinIcon,
} from "@/components/icons";
import { eventConfig, getDirectionsUrl, getTimeDisplay, getVenueLines } from "@/config/event";
import { getCountryOptions } from "@/lib/rsvp/countries";

const highlightIcons = [FilmIcon, BookIcon, HeartIcon];

export default function Home() {
  const { contact, evening, rsvp } = eventConfig;
  const venueLines = getVenueLines();
  // Built on the server so option labels match exactly between server and browser.
  const countries = getCountryOptions();

  return (
    <>
      <a
        href="#rsvp"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-ivory"
      >
        Skip to RSVP form
      </a>

      <main>
        {/* 1–4. Invitation, event details, directions and call to action */}
        <section
          aria-labelledby="event-title"
          className="invitation-surface px-3 pt-4 pb-12 sm:px-6 sm:pt-12 sm:pb-20"
        >
          <div className="invitation-frame mx-auto max-w-3xl px-5 pt-7 pb-7 sm:px-12 sm:pt-14 sm:pb-12">
            <div className="flex flex-col items-center text-center">
              <Wordmark className="motion-safe:animate-rise" />

              <Ornament className="mt-5 sm:mt-7 motion-safe:animate-rise [animation-delay:120ms]" />

              <p className="mt-4 text-sm font-semibold tracking-[0.3em] text-orange-text uppercase sm:mt-6 motion-safe:animate-rise [animation-delay:180ms]">
                You’re invited
              </p>

              <h1
                id="event-title"
                className="mt-3 font-display text-[2.6rem] leading-[1.02] font-semibold tracking-[0.02em] text-forest sm:text-7xl motion-safe:animate-rise [animation-delay:240ms]"
              >
                DEEP ELEVATE <span className="text-gold-text">2026</span>
              </h1>

              <p className="mt-3 font-display text-2xl text-forest-soft italic sm:text-3xl motion-safe:animate-rise [animation-delay:300ms]">
                {eventConfig.tagline}
              </p>

              <p className="mt-4 max-w-md text-lg leading-relaxed text-forest sm:mt-5 sm:text-xl motion-safe:animate-rise [animation-delay:360ms]">
                {eventConfig.anniversaryMessage}
              </p>
            </div>

            {/* 2. Event information */}
            <div className="mt-6 rounded-2xl border border-gold/35 bg-white/70 p-4 shadow-[0_18px_40px_-28px_rgb(19_38_25/0.45)] backdrop-blur-[2px] sm:mt-10 sm:p-7 motion-safe:animate-rise [animation-delay:420ms]">
              <h2 className="sr-only">Event details</h2>
              <dl className="grid gap-4 sm:grid-cols-3 sm:gap-6">
                <Detail icon={<CalendarIcon />} label="Date">
                  {eventConfig.date.display}
                </Detail>
                <Detail icon={<ClockIcon />} label="Time">
                  {getTimeDisplay()}
                </Detail>
                <Detail icon={<PinIcon />} label="Venue">
                  {venueLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </Detail>
              </dl>

              {rsvp.deadlineDisplay && (
                <p className="mt-5 border-t border-gold/25 pt-4 text-center text-sm text-forest-soft">
                  Kindly respond by{" "}
                  <strong className="font-semibold text-forest">{rsvp.deadlineDisplay}</strong>.
                </p>
              )}

              {/* 3. Directions */}
              <div className="mt-4 flex justify-center border-t border-gold/25 pt-3 sm:mt-5 sm:justify-end sm:pt-4">
                <a
                  href={getDirectionsUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-full px-3 py-2 font-semibold text-orange-text underline decoration-orange/40 underline-offset-4 transition-colors hover:text-forest hover:decoration-forest"
                >
                  <PinIcon width={18} height={18} />
                  Get directions
                  <ArrowIcon className="transition-transform group-hover:translate-x-0.5" />
                  <span className="sr-only">(opens Google Maps in a new tab)</span>
                </a>
              </div>
            </div>

            {/* 4. Primary call to action */}
            <div className="mt-6 flex justify-center sm:mt-8 motion-safe:animate-rise [animation-delay:500ms]">
              <a
                href="#rsvp"
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-forest px-5 py-4 text-[1.05rem] font-semibold whitespace-nowrap text-ivory shadow-[0_10px_30px_-12px_rgb(19_38_25/0.65)] ring-1 ring-gold/40 transition-colors hover:bg-forest-deep sm:w-auto sm:px-8 sm:text-lg"
              >
                Confirm your attendance
                <ArrowDownIcon />
              </a>
            </div>
          </div>
        </section>

        {/* 5. About the evening */}
        <section aria-labelledby="evening-title" className="bg-ivory-deep px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-4xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold tracking-[0.3em] text-orange-text uppercase">
                The evening
              </p>
              <h2
                id="evening-title"
                className="mt-3 font-display text-4xl leading-tight font-semibold text-forest sm:text-5xl"
              >
                {evening.heading}
              </h2>
              <Ornament className="mx-auto mt-5" />
              <p className="mt-6 text-lg leading-relaxed text-forest-soft">{evening.intro}</p>
            </div>

            <ul className="mt-12 grid gap-5 sm:grid-cols-3">
              {evening.highlights.map((item, i) => {
                const Icon = highlightIcons[i % highlightIcons.length]!;
                return (
                  <li
                    key={item.title}
                    className="rounded-2xl border border-gold/30 bg-ivory p-6 text-center shadow-[0_14px_30px_-26px_rgb(19_38_25/0.5)]"
                  >
                    <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-gold/50 text-orange-text">
                      <Icon />
                    </span>
                    <h3 className="mt-4 font-display text-2xl font-semibold text-forest">
                      {item.title}
                    </h3>
                    <p className="mt-2 leading-relaxed text-forest-soft">{item.body}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* 6. RSVP */}
        <section id="rsvp" aria-labelledby="rsvp-title" className="px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-xl">
            <div className="text-center">
              <p className="text-sm font-semibold tracking-[0.3em] text-orange-text uppercase">RSVP</p>
              <h2
                id="rsvp-title"
                className="mt-3 font-display text-4xl leading-tight font-semibold text-forest sm:text-5xl"
              >
                Confirm your attendance
              </h2>
              <Ornament className="mx-auto mt-5" />
              <p className="mt-5 text-lg leading-relaxed text-forest-soft">
                Please let us know if you will be joining us on {eventConfig.date.dayMonth}.
              </p>
            </div>

            <div className="mt-10 rounded-3xl border border-gold/30 bg-white/80 p-5 shadow-[0_24px_60px_-40px_rgb(19_38_25/0.55)] sm:p-9">
              <RsvpForm countries={countries} />
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="bg-forest px-4 py-12 text-ivory sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <p className="text-base leading-relaxed text-ivory/90">
            For enquiries or changes to your RSVP:{" "}
            <span className="whitespace-nowrap font-semibold text-ivory">
              {contact.name} · {contact.phoneDisplay}
            </span>
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <a
              href={contact.phoneHref}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-gold-soft/60 px-6 py-3 font-semibold text-ivory transition-colors hover:bg-ivory hover:text-forest"
            >
              <PhoneIcon />
              Call {contact.name}
            </a>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-gold-soft/60 px-6 py-3 font-semibold text-ivory transition-colors hover:bg-ivory hover:text-forest"
            >
              <ChatIcon />
              WhatsApp {contact.name}
              <span className="sr-only">(opens WhatsApp)</span>
            </a>
          </div>
          <div className="mt-4 h-px w-24 bg-gold-soft/40" aria-hidden="true" />
          <p className="text-sm text-ivory/70">
            {eventConfig.organisation.shortName} · {eventConfig.organisation.fullName}
          </p>
        </div>
      </footer>
    </>
  );
}

function Detail({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 sm:flex-col sm:items-center sm:text-center">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-forest text-gold-soft sm:size-11">
        {icon}
      </span>
      <div>
        <dt className="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">{label}</dt>
        <dd className="mt-1 text-lg leading-snug font-medium text-forest-deep">{children}</dd>
      </div>
    </div>
  );
}
