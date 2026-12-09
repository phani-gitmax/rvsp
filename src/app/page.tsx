import { LineArt } from "@/components/LineArt";
import { RsvpForm } from "@/components/RsvpForm";
import { Wordmark } from "@/components/Wordmark";
import { YearsSeal } from "@/components/YearsSeal";
import {
  ArrowDownIcon,
  ArrowIcon,
  ChatIcon,
  PhoneIcon,
  PinIcon,
} from "@/components/icons";
import { eventConfig, getDirectionsUrl, getTimeDisplay, getVenueLines } from "@/config/event";
import { getCountryOptions } from "@/lib/rsvp/countries";

/** Renders the anniversary message with "12 years" emphasised, as on the printed card. */
function AnniversaryMessage({ text }: { text: string }) {
  const match = text.match(/(\d+\s+years)/i);
  if (!match || match.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, match.index)}
      <em className="font-bold text-orange-text">{match[1]}</em>
      {text.slice(match.index + match[1].length)}
    </>
  );
}

function RuleBlock({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`border-l-[3px] border-orange pl-4 sm:pl-5 ${className}`}>{children}</div>;
}

export default function Home() {
  const { contact, evening, rsvp, organisation, website } = eventConfig;
  const venueLines = getVenueLines();
  // Built on the server so option labels match exactly between server and browser.
  const countries = getCountryOptions();

  return (
    <>
      <a
        href="#rsvp"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-navy focus:px-5 focus:py-3 focus:text-cream"
      >
        Skip to RSVP form
      </a>

      <main>
        {/* 1–4. Invitation, event details, directions and call to action */}
        <section aria-labelledby="event-title" className="paper relative overflow-hidden">
          <LineArt className="pointer-events-none absolute top-0 -right-16 h-[30rem] w-40 opacity-50 sm:-right-6 sm:h-[36rem] sm:w-56 sm:opacity-70 lg:inset-y-0 lg:right-0 lg:h-full lg:w-[34%] lg:opacity-100" />

          <div className="relative mx-auto max-w-6xl px-5 pt-6 pb-12 sm:px-10 sm:pt-10 sm:pb-20 lg:pb-24">
            <header className="flex items-start justify-between gap-4 motion-safe:animate-rise">
              <Wordmark priority className="w-[13.5rem] sm:w-[20rem]" />
              <YearsSeal className="size-[4.5rem] shrink-0 sm:size-28 lg:hidden" />
            </header>

            <div className="mt-8 max-w-xl sm:mt-12 lg:mt-14 lg:max-w-[38rem]">
              <p className="font-display text-2xl text-navy sm:text-3xl motion-safe:animate-rise [animation-delay:100ms]">
                {eventConfig.tagline}
              </p>
              <div
                className="mt-4 h-[3px] w-24 bg-orange motion-safe:animate-rise [animation-delay:140ms]"
                aria-hidden="true"
              />

              <p className="mt-7 text-sm font-semibold tracking-[0.28em] text-orange-text uppercase motion-safe:animate-rise [animation-delay:180ms]">
                You’re invited
              </p>
              <h1
                id="event-title"
                className="mt-2 font-display font-medium text-navy motion-safe:animate-rise [animation-delay:220ms]"
              >
                <span className="block text-[3.6rem] leading-[0.95] sm:text-8xl">DEEP</span>
                <span className="block text-[3.6rem] leading-[0.95] sm:text-8xl">ELEVATE</span>
                <span className="mt-3 block text-3xl tracking-[0.35em] sm:text-4xl">2026</span>
              </h1>

              {/* 2. Event information */}
              <RuleBlock className="mt-9 motion-safe:animate-rise [animation-delay:300ms]">
                <h2 className="sr-only">Event details</h2>
                <dl>
                  <dt className="sr-only">Date</dt>
                  <dd className="text-[1.45rem] leading-tight font-bold text-navy sm:text-3xl">
                    {eventConfig.date.display}
                  </dd>
                  <dt className="sr-only">Time</dt>
                  <dd className="mt-1 text-xl text-navy sm:text-2xl">{getTimeDisplay()}</dd>
                  <dt className="sr-only">Venue</dt>
                  <dd className="mt-4 text-xl text-navy sm:text-2xl">
                    {venueLines.map((line, i) => (
                      <span key={line} className="block">
                        {i === 0 ? `at ${line}` : line}
                      </span>
                    ))}
                  </dd>
                </dl>

                {/* 3. Directions */}
                <a
                  href={getDirectionsUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-3 inline-flex items-center gap-2 py-1 font-semibold text-orange-text underline decoration-orange/50 decoration-2 underline-offset-4 transition-colors hover:text-navy hover:decoration-navy"
                >
                  <PinIcon width={18} height={18} />
                  Get directions
                  <ArrowIcon className="transition-transform group-hover:translate-x-0.5" />
                  <span className="sr-only">(opens Google Maps in a new tab)</span>
                </a>

                {rsvp.deadlineDisplay && (
                  <p className="mt-3 text-navy-soft">
                    Kindly respond by <strong className="text-navy">{rsvp.deadlineDisplay}</strong>.
                  </p>
                )}
              </RuleBlock>

              <RuleBlock className="mt-7 motion-safe:animate-rise [animation-delay:360ms]">
                <p className="text-xl leading-snug text-navy sm:text-2xl">
                  <AnniversaryMessage text={eventConfig.anniversaryMessage} />
                </p>
              </RuleBlock>

              {/* 4. Primary call to action */}
              <div className="mt-9 motion-safe:animate-rise [animation-delay:420ms]">
                <a
                  href="#rsvp"
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-orange-deep px-6 py-4 text-[1.05rem] font-semibold whitespace-nowrap text-white shadow-[0_12px_28px_-12px_rgb(194_80_26/0.7)] transition-colors hover:bg-orange-text sm:w-auto sm:px-9 sm:text-lg"
                >
                  Confirm your attendance
                  <ArrowDownIcon />
                </a>
              </div>
            </div>

            <YearsSeal className="absolute top-12 right-[36%] hidden size-32 lg:block" />
          </div>
        </section>

        {/* 5. About the evening */}
        <section
          aria-labelledby="evening-title"
          className="relative isolate overflow-hidden bg-navy px-5 py-20 text-cream sm:px-10 sm:py-28"
        >
          <LineArt className="pointer-events-none absolute inset-y-0 -left-24 -z-10 h-full w-72 opacity-20 sm:-left-10 sm:w-96" />
          <div className="mx-auto max-w-5xl">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold tracking-[0.28em] text-sun uppercase">The evening</p>
              <h2
                id="evening-title"
                className="mt-4 font-display text-4xl leading-[1.1] font-medium text-white sm:text-6xl"
              >
                {evening.heading}
              </h2>
              <div className="mt-6 h-[3px] w-20 bg-orange" aria-hidden="true" />
              <p className="mt-7 text-lg leading-relaxed text-cream/90 sm:text-xl">{evening.intro}</p>
            </div>

            <ol className="mt-14 grid gap-10 sm:mt-20 sm:grid-cols-3 sm:gap-8">
              {evening.highlights.map((item, i) => (
                <li key={item.title} className="border-t border-sun/40 pt-6">
                  <span
                    className="block font-display text-6xl leading-none font-medium text-orange sm:text-7xl"
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-medium text-white sm:text-[1.75rem]">
                    {item.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-cream/85">{item.body}</p>
                </li>
              ))}
            </ol>

            <p className="mt-16 text-center font-display text-2xl text-sun italic sm:mt-20 sm:text-3xl">
              {evening.closing}
            </p>
          </div>
        </section>

        {/* 6. RSVP */}
        <section id="rsvp" aria-labelledby="rsvp-title" className="paper px-5 py-16 sm:px-10 sm:py-24">
          <div className="mx-auto max-w-xl">
            <p className="text-sm font-semibold tracking-[0.28em] text-orange-text uppercase">RSVP</p>
            <h2
              id="rsvp-title"
              className="mt-3 font-display text-4xl leading-tight font-medium text-navy sm:text-5xl"
            >
              Confirm your attendance
            </h2>
            <div className="mt-5 h-[3px] w-20 bg-orange" aria-hidden="true" />
            <p className="mt-5 text-lg leading-relaxed text-navy-soft">
              Please let us know if you will be joining us on {eventConfig.date.dayMonth}.
            </p>

            <div className="mt-10 rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_24px_60px_-40px_rgb(26_57_78/0.55)] sm:p-9">
              <RsvpForm countries={countries} />
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="bg-navy px-5 py-12 text-cream sm:px-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 text-center">
          <Wordmark variant="dark" className="w-[13rem]" />
          <p className="text-base leading-relaxed text-cream/90">
            Questions or changes to your RSVP? Contact{" "}
            <span className="font-semibold whitespace-nowrap text-white">
              {contact.name}, {contact.phoneDisplay}
            </span>
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <a
              href={contact.phoneHref}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-sun/70 px-6 py-3 font-semibold text-white transition-colors hover:bg-sun hover:text-navy"
            >
              <PhoneIcon />
              Call
              <span className="sr-only"> {contact.name}</span>
            </a>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-sun/70 px-6 py-3 font-semibold text-white transition-colors hover:bg-sun hover:text-navy"
            >
              <ChatIcon />
              WhatsApp
              <span className="sr-only"> {contact.name} (opens WhatsApp)</span>
            </a>
          </div>
          <div className="h-px w-24 bg-sun/50" aria-hidden="true" />
          <p className="text-sm text-cream/75">
            {organisation.fullName} ·{" "}
            <a
              href={website.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-sun/60 underline-offset-4 hover:text-white"
            >
              {website.display}
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
