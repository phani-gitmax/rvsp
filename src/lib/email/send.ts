import "server-only";

import { createHash } from "node:crypto";
import { eventConfig, getSiteUrl } from "@/config/event";
import { buildConfirmationEmail, type ConfirmationDetails } from "./template";

/**
 * Sends the RSVP confirmation email through Resend (https://resend.com).
 * Disabled until RESEND_API_KEY and RSVP_EMAIL_FROM are set. Never throws:
 * an email problem must not undo a saved RSVP. Logs error codes only.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 6_000;

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RSVP_EMAIL_FROM);
}

export async function sendConfirmationEmail(
  to: string,
  details: ConfirmationDetails,
  logError: (code: string) => void = () => {},
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RSVP_EMAIL_FROM;
  if (!apiKey || !from) return false;

  const { subject, html, text } = buildConfirmationEmail(details, getSiteUrl().toString());
  const replyTo = process.env.RSVP_EMAIL_REPLY_TO;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        // Same guest + event never gets two copies, even if a request is retried.
        "Idempotency-Key": createHash("sha256")
          .update(`${eventConfig.slug}:${to}`)
          .digest("hex"),
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      logError(`email_failed (status_${response.status})`);
      return false;
    }
    return true;
  } catch (error) {
    logError(controller.signal.aborted ? "email_failed (timeout)" : "email_failed (network)");
    void error;
    return false;
  } finally {
    clearTimeout(timer);
  }
}
