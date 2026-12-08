import "server-only";

import { createHmac } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CreateRsvpOutcome, RsvpStore } from "@/lib/rsvp/submit";

/**
 * Server-only access to Supabase with the service-role key.
 * This module must never be imported from a Client Component; the
 * `server-only` import above makes the build fail if it is.
 */

let cachedClient: SupabaseClient | null = null;

export class MissingConfigError extends Error {}

function getAdminClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new MissingConfigError("missing_supabase_env");
  }

  cachedClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-application-name": "deep-elevate-rsvp" } },
  });
  return cachedClient;
}

function readPositiveInt(name: string): number | null {
  const raw = process.env[name];
  if (!raw) return null;
  const value = Number.parseInt(raw, 10);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export const RATE_LIMIT = {
  windowSeconds: readPositiveInt("RSVP_RATE_LIMIT_WINDOW_SECONDS") ?? 600,
  maxHits: readPositiveInt("RSVP_RATE_LIMIT_MAX") ?? 10,
};

/** HMAC of the client IP so raw addresses are never stored. */
export function rateLimitKeyFor(ip: string | null): string {
  const secret =
    process.env.RATE_LIMIT_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    "deep-elevate";
  return createHmac("sha256", secret).update(`rsvp:${ip ?? "unknown"}`).digest("hex");
}

export const supabaseRsvpStore: RsvpStore = {
  async hitRateLimit(key) {
    const { data, error } = await getAdminClient().rpc("rsvp_rate_limit_hit", {
      p_key: key,
      p_window_seconds: RATE_LIMIT.windowSeconds,
      p_max_hits: RATE_LIMIT.maxHits,
    });
    if (error) throw new Error(`rate_limit_rpc:${error.code ?? "unknown"}`);
    return data === true;
  },

  async createRsvp(record) {
    const { data, error } = await getAdminClient().rpc("create_rsvp", {
      p_event_slug: record.eventSlug,
      p_full_name: record.fullName,
      p_email: record.email,
      p_phone: record.phone,
      p_guest_count: record.guestCount,
      p_consent_recorded_at: record.consentRecordedAt,
      p_max_total_guests: readPositiveInt("RSVP_MAX_TOTAL_GUESTS"),
    });
    if (error) throw new Error(`create_rsvp_rpc:${error.code ?? "unknown"}`);
    if (data === "created" || data === "duplicate" || data === "capacity") {
      return data as CreateRsvpOutcome;
    }
    throw new Error("create_rsvp_rpc:unexpected_result");
  },
};
