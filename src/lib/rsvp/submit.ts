import { eventConfig } from "@/config/event";
import { MESSAGES } from "./messages";
import { HONEYPOT_FIELD } from "./submit-constants";
import { getFirstName, validateRsvp, type FieldErrors, type RsvpData } from "./validation";

/**
 * Framework-independent RSVP submission logic. The route handler supplies the
 * database operations, so this can be tested without a network or database.
 */

export type CreateRsvpOutcome = "created" | "duplicate" | "capacity";

export interface RsvpStore {
  /** Returns true when the caller is within the limit. Throws on failure. */
  hitRateLimit(key: string): Promise<boolean>;
  /** Inserts one RSVP atomically. Throws on unexpected database failure. */
  createRsvp(
    record: RsvpData & { eventSlug: string; consentRecordedAt: string },
  ): Promise<CreateRsvpOutcome>;
}

export interface SubmissionRequest {
  body: unknown;
  /** Hashed or opaque client key for rate limiting. Never a raw IP in logs. */
  rateLimitKey: string;
}

export type SubmissionResponse =
  | { status: 200; body: { ok: true; firstName: string; guestCount: number; emailSent: boolean } }
  | { status: 400; body: { ok: false; code: "validation"; message: string; fieldErrors: FieldErrors } }
  | { status: 400; body: { ok: false; code: "bad_request"; message: string } }
  | { status: 409; body: { ok: false; code: "duplicate"; message: string } }
  | { status: 409; body: { ok: false; code: "capacity"; message: string } }
  | { status: 429; body: { ok: false; code: "rate_limited"; message: string } }
  | { status: 503; body: { ok: false; code: "unavailable"; message: string } };

export { HONEYPOT_FIELD };

export interface SubmissionDeps {
  store: RsvpStore;
  now?: () => Date;
  /** Logs an error code only. Never pass guest details here. */
  logError?: (code: string) => void;
  /**
   * Sends the confirmation email after a successful save. Returns whether it
   * was sent. Must not throw; the RSVP stands even if email fails.
   */
  sendConfirmation?: (
    to: string,
    details: { firstName: string; guestCount: number },
  ) => Promise<boolean>;
  /**
   * Copies the saved RSVP to an external sheet (e.g. Google Sheets).
   * Must not throw; the RSVP stands even if the copy fails.
   */
  recordToSheet?: (row: SheetRow) => Promise<boolean>;
}

/** One saved RSVP as copied to the organisers' sheet. */
export interface SheetRow {
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  guestCount: number;
}

/** Error codes from our store are safe to log; anything else is dropped. */
function safeCode(error: unknown): string {
  if (error instanceof Error && /^[A-Za-z0-9_:. -]{1,80}$/.test(error.message)) {
    return ` (${error.message})`;
  }
  return "";
}

export async function handleRsvpSubmission(
  request: SubmissionRequest,
  { store, now = () => new Date(), logError = () => {}, sendConfirmation, recordToSheet }: SubmissionDeps,
): Promise<SubmissionResponse> {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { status: 400, body: { ok: false, code: "bad_request", message: MESSAGES.badRequest } };
  }

  // Bots fill every field. Pretend success so they learn nothing, but store nothing.
  const honeypot = (body as Record<string, unknown>)[HONEYPOT_FIELD];
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    const fake = validateRsvp(body);
    return {
      status: 200,
      body: {
        ok: true,
        firstName: fake.ok ? getFirstName(fake.data.fullName) : "",
        guestCount: fake.ok ? fake.data.guestCount : 1,
        emailSent: false,
      },
    };
  }

  const result = validateRsvp(body);
  if (!result.ok) {
    return {
      status: 400,
      body: { ok: false, code: "validation", message: MESSAGES.validation, fieldErrors: result.errors },
    };
  }

  try {
    const allowed = await store.hitRateLimit(request.rateLimitKey);
    if (!allowed) {
      return { status: 429, body: { ok: false, code: "rate_limited", message: MESSAGES.rateLimited } };
    }
  } catch (error) {
    logError(`rate_limit_failed${safeCode(error)}`);
    return { status: 503, body: { ok: false, code: "unavailable", message: MESSAGES.unavailable } };
  }

  let outcome: CreateRsvpOutcome;
  const submittedAt = now().toISOString();
  try {
    outcome = await store.createRsvp({
      ...result.data,
      eventSlug: eventConfig.slug,
      // Consent is recorded by the server at the moment of submission.
      consentRecordedAt: submittedAt,
    });
  } catch (error) {
    logError(`insert_failed${safeCode(error)}`);
    return { status: 503, body: { ok: false, code: "unavailable", message: MESSAGES.unavailable } };
  }

  if (outcome === "duplicate") {
    return { status: 409, body: { ok: false, code: "duplicate", message: MESSAGES.duplicate } };
  }
  if (outcome === "capacity") {
    return { status: 409, body: { ok: false, code: "capacity", message: MESSAGES.capacity } };
  }

  const firstName = getFirstName(result.data.fullName);
  const { fullName, email, phone, guestCount } = result.data;

  // Email and sheet copy run side by side; neither can undo the saved RSVP.
  const [emailSent] = await Promise.all([
    sendConfirmation
      ? sendConfirmation(email, { firstName, guestCount }).catch(() => {
          logError("email_failed");
          return false;
        })
      : Promise.resolve(false),
    recordToSheet
      ? recordToSheet({ submittedAt, fullName, email, phone, guestCount }).catch(() => {
          logError("sheet_failed");
          return false;
        })
      : Promise.resolve(false),
  ]);

  return {
    status: 200,
    body: { ok: true, firstName, guestCount: result.data.guestCount, emailSent },
  };
}
