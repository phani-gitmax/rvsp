"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { eventConfig } from "@/config/event";
import type { CountryOption } from "@/lib/rsvp/countries";
import { MESSAGES, emailSentMessage, successMessage } from "@/lib/rsvp/messages";
import { HONEYPOT_FIELD } from "@/lib/rsvp/submit-constants";
import {
  DEFAULT_COUNTRY,
  LIMITS,
  validateField,
  validateRsvp,
  type FieldErrors,
  type RsvpField,
} from "@/lib/rsvp/validation";
import { CheckIcon } from "./icons";

interface FormValues {
  fullName: string;
  email: string;
  phoneCountry: string;
  phoneNumber: string;
  guestCount: string;
  consent: boolean;
}

const INITIAL: FormValues = {
  fullName: "",
  email: "",
  phoneCountry: DEFAULT_COUNTRY,
  phoneNumber: "",
  guestCount: "1",
  consent: false,
};

const FIELD_ORDER: RsvpField[] = [
  "fullName",
  "email",
  "phoneCountry",
  "phoneNumber",
  "guestCount",
  "consent",
];

const FIELD_LABELS: Record<RsvpField, string> = {
  fullName: "Full name",
  email: "Email address",
  phoneCountry: "Country code",
  phoneNumber: "Contact number",
  guestCount: "Total guests",
  consent: "Consent",
};

type Status = "idle" | "submitting" | "success";

const REQUEST_TIMEOUT_MS = 15_000;

export function RsvpForm({ countries }: { countries: CountryOption[] }) {
  const uid = useId();
  const ids = (name: string) => `${uid}-${name}`;

  const [values, setValues] = useState<FormValues>(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<RsvpField, boolean>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [formError, setFormError] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    firstName: string;
    guestCount: number;
    email: string | null;
  } | null>(null);

  const inFlight = useRef(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);

  const selectedCountry =
    countries.find((c) => c.code === values.phoneCountry) ?? countries[0];

  function update<K extends keyof FormValues>(name: K, value: FormValues[K]) {
    const next = { ...values, [name]: value };
    setValues(next);
    setFormError(null);
    // Once a field has been visited, keep its message in step with what is typed.
    const field = name as RsvpField;
    if (touched[field] || errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, next) }));
    }
    if (name === "phoneCountry" && (touched.phoneNumber || errors.phoneNumber)) {
      setErrors((prev) => ({ ...prev, phoneNumber: validateField("phoneNumber", next) }));
    }
  }

  function blur(field: RsvpField) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, values) }));
  }

  function stepGuests(delta: number) {
    const current = Number.parseInt(values.guestCount, 10);
    const base = Number.isFinite(current) ? current : 0;
    const next = Math.min(LIMITS.guestMax, Math.max(LIMITS.guestMin, base + delta));
    update("guestCount", String(next));
  }


  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return; // Ignore double taps while a request is pending.

    const check = validateRsvp(values);
    if (!check.ok) {
      setErrors(check.errors);
      setTouched(Object.fromEntries(FIELD_ORDER.map((f) => [f, true])));
      setShowSummary(true);
      setFormError(null);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    inFlight.current = true;
    setStatus("submitting");
    setShowSummary(false);
    setFormError(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          [HONEYPOT_FIELD]: honeypotRef.current?.value ?? "",
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        code?: string;
        firstName?: string;
        guestCount?: number;
        emailSent?: boolean;
        fieldErrors?: FieldErrors;
      } | null;

      if (response.ok && data?.ok) {
        setConfirmed({
          firstName: data.firstName ?? "",
          guestCount: data.guestCount ?? check.data.guestCount,
          // Mention the email only when the server confirms it was actually sent.
          email: data.emailSent === true ? check.data.email : null,
        });
        setStatus("success");
        requestAnimationFrame(() => successRef.current?.focus());
        return;
      }

      if (data?.code === "validation" && data.fieldErrors) {
        setErrors(data.fieldErrors);
        setShowSummary(true);
        setStatus("idle");
        requestAnimationFrame(() => summaryRef.current?.focus());
        return;
      }

      setFormError(data?.message ?? MESSAGES.unavailable);
      setStatus("idle");
      requestAnimationFrame(() => alertRef.current?.focus());
    } catch {
      setFormError(MESSAGES.network);
      setStatus("idle");
      requestAnimationFrame(() => alertRef.current?.focus());
    } finally {
      clearTimeout(timer);
      inFlight.current = false;
    }
  }

  if (status === "success" && confirmed) {
    return (
      <div
        className="rounded-2xl border border-navy/15 bg-success-bg px-6 py-10 text-center sm:px-10"
        role="status"
        aria-live="polite"
      >
        <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-orange-deep text-white">
          <CheckIcon width={28} height={28} strokeWidth={2} />
        </span>
        <h3
          ref={successRef}
          tabIndex={-1}
          className="font-display text-3xl font-semibold text-navy outline-none"
        >
          RSVP confirmed
        </h3>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-navy">
          {successMessage(confirmed.firstName, confirmed.guestCount)}
        </p>
        {confirmed.email && (
          <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-navy-soft">
            {emailSentMessage(confirmed.email)}
          </p>
        )}
        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-navy-soft">
          Need to make a change? Contact {eventConfig.contact.name} on{" "}
          <a
            href={eventConfig.contact.phoneHref}
            className="font-semibold text-navy underline decoration-orange underline-offset-4"
          >
            {eventConfig.contact.phoneDisplay}
          </a>
          .
        </p>
      </div>
    );
  }

  const submitting = status === "submitting";
  const summaryItems = FIELD_ORDER.filter((f) => errors[f]);

  const inputBase =
    "block w-full rounded-xl border bg-white px-4 py-3 text-base text-navy-deep shadow-[inset_0_1px_2px_rgb(26_57_78/0.06)] transition-colors placeholder:text-navy-soft/60 focus:border-navy focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange disabled:opacity-60";
  const borderFor = (f: RsvpField) =>
    errors[f] ? "border-error" : "border-navy/25 hover:border-navy/45";
  const describedBy = (f: RsvpField, extra?: string) =>
    [extra, errors[f] ? ids(`${f}-error`) : null].filter(Boolean).join(" ") || undefined;

  return (
    <form noValidate onSubmit={onSubmit} aria-describedby={ids("required-note")} className="space-y-6">
      <p id={ids("required-note")} className="text-sm text-navy-soft">
        All fields are required.
      </p>

      {showSummary && summaryItems.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby={ids("summary-title")}
          className="rounded-xl border border-error/40 bg-error-bg p-4 outline-none focus-visible:outline-3 focus-visible:outline-error"
        >
          <p id={ids("summary-title")} className="font-semibold text-error">
            {MESSAGES.validation}
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-error">
            {summaryItems.map((f) => (
              <li key={f}>
                <a
                  href={`#${ids(f)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(ids(f))?.focus();
                  }}
                  className="underline underline-offset-2"
                >
                  {FIELD_LABELS[f]}: {errors[f]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {formError && (
        <div
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl border border-error/40 bg-error-bg p-4 font-medium text-error outline-none focus-visible:outline-3 focus-visible:outline-error"
        >
          {formError}
        </div>
      )}

      {/* Full name */}
      <div>
        <label htmlFor={ids("fullName")} className="mb-2 block font-semibold text-navy">
          Full name
        </label>
        <input
          id={ids("fullName")}
          name="fullName"
          type="text"
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="next"
          required
          maxLength={LIMITS.nameMax}
          value={values.fullName}
          onChange={(e) => update("fullName", e.target.value)}
          onBlur={() => blur("fullName")}
          aria-invalid={errors.fullName ? true : undefined}
          aria-describedby={describedBy("fullName")}
          disabled={submitting}
          className={`${inputBase} ${borderFor("fullName")}`}
        />
        <FieldError id={ids("fullName-error")} message={errors.fullName} />
      </div>

      {/* Email */}
      <div>
        <label htmlFor={ids("email")} className="mb-2 block font-semibold text-navy">
          Email address
        </label>
        <input
          id={ids("email")}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          maxLength={LIMITS.emailMax}
          placeholder="name@example.com"
          value={values.email}
          onChange={(e) => update("email", e.target.value)}
          onBlur={() => blur("email")}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("email")}
          disabled={submitting}
          className={`${inputBase} ${borderFor("email")}`}
        />
        <FieldError id={ids("email-error")} message={errors.email} />
      </div>

      {/* Contact number */}
      <fieldset>
        <legend className="mb-2 block font-semibold text-navy">Contact number</legend>
        <div className="flex gap-2">
          <div
            className={`relative shrink-0 rounded-xl border bg-white transition-colors focus-within:border-navy focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-orange ${borderFor("phoneCountry")}`}
          >
            {/* Compact visible label; the native select sits on top for full accessibility. */}
            <span
              aria-hidden="true"
              className="pointer-events-none flex h-full items-center gap-1.5 py-3 pr-8 pl-3.5 text-base text-navy-deep"
            >
              <span className="text-xs font-semibold tracking-wide text-navy-soft">
                {selectedCountry?.code}
              </span>
              <span>{selectedCountry?.dialCode}</span>
            </span>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-navy-soft"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
            <label htmlFor={ids("phoneCountry")} className="sr-only">
              Country code
            </label>
            <select
              id={ids("phoneCountry")}
              name="phoneCountry"
              autoComplete="tel-country-code"
              value={values.phoneCountry}
              onChange={(e) => update("phoneCountry", e.target.value)}
              onBlur={() => blur("phoneCountry")}
              aria-invalid={errors.phoneCountry ? true : undefined}
              aria-describedby={describedBy("phoneCountry")}
              disabled={submitting}
              className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor={ids("phoneNumber")} className="sr-only">
              Phone number
            </label>
            <input
              id={ids("phoneNumber")}
              name="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              enterKeyHint="next"
              required
              maxLength={LIMITS.phoneInputMax}
              placeholder={values.phoneCountry === "IN" ? "98765 43210" : "Phone number"}
              value={values.phoneNumber}
              onChange={(e) => update("phoneNumber", e.target.value)}
              onBlur={() => blur("phoneNumber")}
              aria-invalid={errors.phoneNumber ? true : undefined}
              aria-describedby={describedBy("phoneNumber", ids("phone-hint"))}
              disabled={submitting}
              className={`${inputBase} ${borderFor("phoneNumber")}`}
            />
          </div>
        </div>
        <p id={ids("phone-hint")} className="mt-2 text-sm text-navy-soft">
          Choose your country code, then enter your number.
        </p>
        <FieldError id={ids("phoneCountry-error")} message={errors.phoneCountry} />
        <FieldError id={ids("phoneNumber-error")} message={errors.phoneNumber} />
      </fieldset>

      {/* Guest count */}
      <div>
        <label htmlFor={ids("guestCount")} className="mb-2 block font-semibold text-navy">
          Total guests, including you
        </label>
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={() => stepGuests(-1)}
            disabled={submitting || Number(values.guestCount) <= LIMITS.guestMin}
            aria-label="Decrease number of guests"
            aria-controls={ids("guestCount")}
            className="flex w-12 shrink-0 items-center justify-center rounded-xl border border-navy/25 bg-white text-2xl leading-none text-navy transition-colors hover:border-navy/45 hover:bg-cream-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span aria-hidden="true">−</span>
          </button>
          <input
            id={ids("guestCount")}
            name="guestCount"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            enterKeyHint="next"
            required
            maxLength={3}
            value={values.guestCount}
            onChange={(e) => update("guestCount", e.target.value.replace(/[^\d]/g, ""))}
            onBlur={() => blur("guestCount")}
            aria-invalid={errors.guestCount ? true : undefined}
            aria-describedby={describedBy("guestCount", ids("guest-hint"))}
            disabled={submitting}
            className={`${inputBase} ${borderFor("guestCount")} w-24 text-center text-lg font-semibold`}
          />
          <button
            type="button"
            onClick={() => stepGuests(1)}
            disabled={submitting || Number(values.guestCount) >= LIMITS.guestMax}
            aria-label="Increase number of guests"
            aria-controls={ids("guestCount")}
            className="flex w-12 shrink-0 items-center justify-center rounded-xl border border-navy/25 bg-white text-2xl leading-none text-navy transition-colors hover:border-navy/45 hover:bg-cream-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
        <p id={ids("guest-hint")} className="mt-2 text-sm text-navy-soft">
          Please include yourself in this number.
        </p>
        <FieldError id={ids("guestCount-error")} message={errors.guestCount} />
      </div>

      {/* Honeypot: hidden from people and assistive technology; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={ids(HONEYPOT_FIELD)}>Leave this field empty</label>
        <input
          ref={honeypotRef}
          id={ids(HONEYPOT_FIELD)}
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      {/* Consent, with the privacy notice one tap away */}
      <div className="rounded-xl bg-cream/70 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <input
            id={ids("consent")}
            name="consent"
            type="checkbox"
            required
            checked={values.consent}
            onChange={(e) => {
              update("consent", e.target.checked);
              setTouched((prev) => ({ ...prev, consent: true }));
              setErrors((prev) => ({
                ...prev,
                consent: validateField("consent", { ...values, consent: e.target.checked }),
              }));
            }}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={describedBy("consent", ids("privacy-note"))}
            disabled={submitting}
            className="mt-0.5 size-5 shrink-0 cursor-pointer rounded accent-orange-deep"
          />
          <div className="leading-snug">
            <label htmlFor={ids("consent")} className="cursor-pointer text-navy">
              I agree to be contacted about this event using the details provided.
            </label>{" "}
            <button
              type="button"
              onClick={() => setShowPrivacy((open) => !open)}
              aria-expanded={showPrivacy}
              aria-controls={ids("privacy-note")}
              className="inline font-semibold text-orange-text underline decoration-orange/50 decoration-2 underline-offset-4 hover:text-navy hover:decoration-navy"
            >
              Privacy notice
            </button>
          </div>
        </div>
        <p
          id={ids("privacy-note")}
          hidden={!showPrivacy}
          className="mt-3 border-l-[3px] border-orange pl-3 text-sm leading-relaxed text-navy-soft"
        >
          {eventConfig.organisation.shortName} collects your name, email address, contact number
          and party size only to manage attendance at {eventConfig.nameInText} and to communicate
          with you about this event, including confirming your RSVP. By ticking the box you
          confirm you have read this notice. To change or remove your details, contact{" "}
          {eventConfig.contact.name} on {eventConfig.contact.phoneDisplay}.
        </p>
        <FieldError id={ids("consent-error")} message={errors.consent} />
      </div>

      <button
        type="submit"
        disabled={submitting}
        aria-disabled={submitting}
        className="flex w-full items-center justify-center gap-3 rounded-full bg-orange-deep px-8 py-4 text-lg font-semibold text-white shadow-[0_12px_28px_-12px_rgb(194_80_26/0.7)] transition-colors hover:bg-orange-text disabled:cursor-wait disabled:opacity-80"
      >
        {submitting ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Confirming…
          </>
        ) : (
          "Confirm attendance"
        )}
      </button>
      <p className="sr-only" aria-live="polite">
        {submitting ? "Submitting your RSVP, please wait." : ""}
      </p>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-medium text-error">
      <svg
        aria-hidden="true"
        className="mt-0.5 shrink-0"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.5v.01" />
      </svg>
      <span>{message}</span>
    </p>
  );
}
