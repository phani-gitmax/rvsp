import { MESSAGES } from "@/lib/rsvp/messages";
import { handleRsvpSubmission } from "@/lib/rsvp/submit";
import { rateLimitKeyFor, supabaseRsvpStore } from "@/lib/supabase/rsvp-store";
import { sendConfirmationEmail } from "@/lib/email/send";
import { recordRsvpToSheet } from "@/lib/sheets/sync";

const MAX_BODY_BYTES = 8 * 1024;

const NO_STORE = { "Cache-Control": "no-store" } as const;

function json(status: number, body: unknown) {
  return Response.json(body, { status, headers: NO_STORE });
}

/** Client IP as reported by the hosting proxy (Vercel sets these headers). */
function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim() || null;
  return request.headers.get("x-real-ip");
}

// Error codes only. Guest details must never reach the logs.
function logError(code: string) {
  console.error(`[rsvp] ${code}`);
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return json(415, { ok: false, code: "bad_request", message: MESSAGES.badRequest });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, code: "bad_request", message: MESSAGES.badRequest });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return json(413, { ok: false, code: "bad_request", message: MESSAGES.badRequest });
    }
    body = JSON.parse(text);
  } catch {
    return json(400, { ok: false, code: "bad_request", message: MESSAGES.badRequest });
  }

  const result = await handleRsvpSubmission(
    { body, rateLimitKey: rateLimitKeyFor(clientIp(request)) },
    {
      store: supabaseRsvpStore,
      logError,
      sendConfirmation: (to, details) => sendConfirmationEmail(to, details, logError),
      recordToSheet: (row) => recordRsvpToSheet(row, logError),
    },
  );

  return json(result.status, result.body);
}
