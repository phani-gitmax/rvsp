import "server-only";

import { eventConfig } from "@/config/event";
import type { SheetRow } from "@/lib/rsvp/submit";

/**
 * Appends each saved RSVP to the organisers' Google Sheet through a Google Apps
 * Script web app (see integrations/google-sheets/Code.gs). Disabled until
 * GOOGLE_SHEETS_WEBHOOK_URL and GOOGLE_SHEETS_WEBHOOK_SECRET are set.
 * Server-to-server only; never throws; logs error codes only.
 */

const TIMEOUT_MS = 8_000;

export function isSheetSyncConfigured(): boolean {
  return Boolean(process.env.GOOGLE_SHEETS_WEBHOOK_URL && process.env.GOOGLE_SHEETS_WEBHOOK_SECRET);
}

/** "9 Dec 2026, 11:55 am" in India time, for a readable sheet column. */
export function formatIst(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export async function recordRsvpToSheet(
  row: SheetRow,
  logError: (code: string) => void = () => {},
): Promise<boolean> {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET;
  if (!url || !secret) return false;
  if (!url.startsWith("https://script.google.com/")) {
    logError("sheet_failed (bad_url)");
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      // text/plain keeps Apps Script happy and avoids a CORS preflight.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret,
        event: eventConfig.slug,
        submittedAt: formatIst(row.submittedAt),
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        guestCount: row.guestCount,
      }),
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      logError(`sheet_failed (status_${response.status})`);
      return false;
    }
    const result = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!result?.ok) {
      const code = typeof result?.error === "string" && /^[a-z_]{1,30}$/.test(result.error) ? result.error : "bad_response";
      logError(`sheet_failed (${code})`);
      return false;
    }
    return true;
  } catch {
    logError(controller.signal.aborted ? "sheet_failed (timeout)" : "sheet_failed (network)");
    return false;
  } finally {
    clearTimeout(timer);
  }
}
