import "server-only";

import { createHash } from "node:crypto";
import { eventConfig, getSiteUrl } from "@/config/event";
import { buildConfirmationEmail, type ConfirmationDetails, type EmailContent } from "./template";

/**
 * Sends the RSVP confirmation email through Brevo (BREVO_API_KEY) or
 * Resend (RESEND_API_KEY). Disabled until one key and RSVP_EMAIL_FROM are set.
 * Never throws: an email problem must not undo a saved RSVP. Logs error codes only.
 */

const TIMEOUT_MS = 6_000;

type Provider = "brevo" | "resend";

function getProvider(): { provider: Provider; apiKey: string } | null {
  if (process.env.BREVO_API_KEY) return { provider: "brevo", apiKey: process.env.BREVO_API_KEY };
  if (process.env.RESEND_API_KEY) return { provider: "resend", apiKey: process.env.RESEND_API_KEY };
  return null;
}

export function isEmailConfigured(): boolean {
  return Boolean(getProvider() && process.env.RSVP_EMAIL_FROM);
}

/** "DEEP Trust <events@deepindia.org>" → { name, email }. */
export function parseAddress(value: string): { name?: string; email: string } {
  const match = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (!match) return { email: value.trim() };
  const name = match[1].replace(/^"|"$/g, "").trim();
  return name ? { name, email: match[2].trim() } : { email: match[2].trim() };
}

function buildRequest(
  provider: Provider,
  apiKey: string,
  to: string,
  from: string,
  replyTo: string | undefined,
  { subject, html, text }: EmailContent,
): { url: string; headers: Record<string, string>; body: unknown } {
  if (provider === "brevo") {
    return {
      url: "https://api.brevo.com/v3/smtp/email",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: {
        sender: parseAddress(from),
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
        ...(replyTo ? { replyTo: parseAddress(replyTo) } : {}),
        tags: [eventConfig.slug],
      },
    };
  }

  return {
    url: "https://api.resend.com/emails",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // Same guest + event never gets two copies, even if a request is retried.
      "Idempotency-Key": createHash("sha256").update(`${eventConfig.slug}:${to}`).digest("hex"),
    },
    body: { from, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) },
  };
}

export async function sendConfirmationEmail(
  to: string,
  details: ConfirmationDetails,
  logError: (code: string) => void = () => {},
): Promise<boolean> {
  const configured = getProvider();
  const from = process.env.RSVP_EMAIL_FROM;
  if (!configured || !from) return false;

  const content = buildConfirmationEmail(details, getSiteUrl().toString());
  const { url, headers, body } = buildRequest(
    configured.provider,
    configured.apiKey,
    to,
    from,
    process.env.RSVP_EMAIL_REPLY_TO || undefined,
    content,
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      logError(`email_failed (${configured.provider}_status_${response.status})`);
      return false;
    }
    return true;
  } catch {
    logError(controller.signal.aborted ? "email_failed (timeout)" : "email_failed (network)");
    return false;
  } finally {
    clearTimeout(timer);
  }
}
