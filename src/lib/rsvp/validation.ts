import {
  parsePhoneNumberFromString,
  isSupportedCountry,
  type CountryCode,
} from "libphonenumber-js";
import { eventConfig } from "@/config/event";

/**
 * Shared RSVP validation, used by the browser for instant feedback and by the
 * server as the source of truth. Never trust the client's result alone.
 */

export const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  emailLocalMax: 64,
  phoneInputMax: 32,
  guestMin: 1,
  guestMax: eventConfig.rsvp.maxGuestsPerRsvp,
} as const;

export const DEFAULT_COUNTRY: CountryCode = "IN";

export type RsvpField =
  | "fullName"
  | "email"
  | "phoneCountry"
  | "phoneNumber"
  | "guestCount"
  | "consent";

export type FieldErrors = Partial<Record<RsvpField, string>>;

/** Raw values as typed into the form or posted to the server. */
export interface RsvpInput {
  fullName?: unknown;
  email?: unknown;
  phoneCountry?: unknown;
  phoneNumber?: unknown;
  guestCount?: unknown;
  consent?: unknown;
}

/** Cleaned, normalised values ready for storage. */
export interface RsvpData {
  fullName: string;
  /** Lower-cased. */
  email: string;
  /** E.164, e.g. +918169161478. */
  phone: string;
  guestCount: number;
}

export type ValidationResult =
  | { ok: true; data: RsvpData }
  | { ok: false; errors: FieldErrors };

// Letters, marks, spaces and common name punctuation in any script.
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u;
// Deliberately pragmatic: one @, no spaces, a dot in the domain, a 2+ char TLD.
const EMAIL_PATTERN =
  /^[^\s@"(),:;<>[\\\]]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

function asString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

export function normaliseName(value: unknown): string {
  return asString(value).normalize("NFC").trim().replace(/\s+/g, " ");
}

export function normaliseEmail(value: unknown): string {
  return asString(value).trim().toLowerCase();
}

export function validateFullName(value: unknown): string | undefined {
  const name = normaliseName(value);
  if (!name) return "Please enter your full name.";
  if (name.length < LIMITS.nameMin) return "Please enter your full name.";
  if (name.length > LIMITS.nameMax)
    return `Please keep your name under ${LIMITS.nameMax} characters.`;
  if (CONTROL_CHARS.test(name) || !NAME_PATTERN.test(name))
    return "Please use letters only, with spaces, hyphens or apostrophes if needed.";
  return undefined;
}

export function validateEmail(value: unknown): string | undefined {
  const email = normaliseEmail(value);
  if (!email) return "Please enter your email address.";
  if (email.length > LIMITS.emailMax) return "This email address is too long.";
  const local = email.split("@")[0] ?? "";
  if (
    local.length > LIMITS.emailLocalMax ||
    !EMAIL_PATTERN.test(email) ||
    email.includes("..")
  ) {
    return "Please enter a valid email address, like name@example.com.";
  }
  return undefined;
}

export function resolveCountry(value: unknown): CountryCode | undefined {
  const code = asString(value).trim().toUpperCase();
  if (!code) return DEFAULT_COUNTRY;
  return isSupportedCountry(code) ? (code as CountryCode) : undefined;
}

/** Returns the E.164 number, or an error message. */
export function normalisePhone(
  country: unknown,
  number: unknown,
): { phone: string } | { error: string; field: "phoneCountry" | "phoneNumber" } {
  const countryCode = resolveCountry(country);
  if (!countryCode)
    return { error: "Please choose a country code.", field: "phoneCountry" };

  const raw = asString(number).trim();
  if (!raw) return { error: "Please enter your contact number.", field: "phoneNumber" };
  if (raw.length > LIMITS.phoneInputMax || !/^[+\d\s().-]+$/.test(raw)) {
    return {
      error: "Please enter digits only, for example 98765 43210.",
      field: "phoneNumber",
    };
  }

  const parsed = parsePhoneNumberFromString(raw, countryCode);
  if (!parsed || !parsed.isValid()) {
    return {
      error:
        "This doesn’t look like a valid number for the selected country. Please check it.",
      field: "phoneNumber",
    };
  }
  return { phone: parsed.number };
}

export function parseGuestCount(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isInteger(value) ? value : undefined;
  const str = asString(value).trim();
  if (!/^\d{1,4}$/.test(str)) return undefined;
  return Number.parseInt(str, 10);
}

export function validateGuestCount(value: unknown): string | undefined {
  if (asString(value).trim() === "") return "Please enter the total number of guests.";
  const count = parseGuestCount(value);
  if (count === undefined || count < LIMITS.guestMin)
    return "Please enter a whole number of 1 or more.";
  if (count > LIMITS.guestMax) {
    return `For a party larger than ${LIMITS.guestMax}, please contact ${eventConfig.contact.name} on ${eventConfig.contact.phoneDisplay}.`;
  }
  return undefined;
}

export function validateConsent(value: unknown): string | undefined {
  if (value === true || value === "true" || value === "on") return undefined;
  return "Please tick this box so we can contact you about the event.";
}

/** Validate a single field, for on-blur feedback in the form. */
export function validateField(field: RsvpField, input: RsvpInput): string | undefined {
  switch (field) {
    case "fullName":
      return validateFullName(input.fullName);
    case "email":
      return validateEmail(input.email);
    case "phoneCountry":
    case "phoneNumber": {
      const result = normalisePhone(input.phoneCountry, input.phoneNumber);
      return "error" in result && result.field === field ? result.error : undefined;
    }
    case "guestCount":
      return validateGuestCount(input.guestCount);
    case "consent":
      return validateConsent(input.consent);
  }
}

export function validateRsvp(input: unknown): ValidationResult {
  const values: RsvpInput =
    input && typeof input === "object" ? (input as RsvpInput) : {};
  const errors: FieldErrors = {};

  const nameError = validateFullName(values.fullName);
  if (nameError) errors.fullName = nameError;

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  const phone = normalisePhone(values.phoneCountry, values.phoneNumber);
  if ("error" in phone) errors[phone.field] = phone.error;

  const guestError = validateGuestCount(values.guestCount);
  if (guestError) errors.guestCount = guestError;

  const consentError = validateConsent(values.consent);
  if (consentError) errors.consent = consentError;

  if (Object.keys(errors).length > 0 || "error" in phone) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      fullName: normaliseName(values.fullName),
      email: normaliseEmail(values.email),
      phone: phone.phone,
      guestCount: parseGuestCount(values.guestCount)!,
    },
  };
}

/** First word of the name, for a friendly greeting. */
export function getFirstName(fullName: string): string {
  return normaliseName(fullName).split(" ")[0] ?? "";
}
