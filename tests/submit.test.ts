import { describe, expect, it, vi } from "vitest";
import { handleRsvpSubmission, type RsvpStore } from "@/lib/rsvp/submit";
import { MESSAGES } from "@/lib/rsvp/messages";

const body = {
  fullName: "Asha Rao",
  email: "ASHA@example.com",
  phoneCountry: "IN",
  phoneNumber: "9876543210",
  guestCount: "2",
  consent: true,
  website: "",
};

function makeStore(overrides: Partial<RsvpStore> = {}): RsvpStore {
  return {
    hitRateLimit: vi.fn().mockResolvedValue(true),
    createRsvp: vi.fn().mockResolvedValue("created"),
    ...overrides,
  };
}

const NOW = new Date("2026-12-10T05:30:00.000Z");

describe("handleRsvpSubmission", () => {
  it("stores a valid RSVP with normalised data and a server-side consent timestamp", async () => {
    const store = makeStore();
    const res = await handleRsvpSubmission(
      { body: { ...body, consentRecordedAt: "1999-01-01T00:00:00Z" }, rateLimitKey: "k" },
      { store, now: () => NOW },
    );

    expect(res).toEqual({ status: 200, body: { ok: true, firstName: "Asha", guestCount: 2, emailSent: false } });
    expect(store.createRsvp).toHaveBeenCalledWith({
      fullName: "Asha Rao",
      email: "asha@example.com",
      phone: "+919876543210",
      guestCount: 2,
      eventSlug: "elevate-2026",
      consentRecordedAt: NOW.toISOString(),
    });
  });

  it("sends a confirmation email to the normalised address after saving", async () => {
    const store = makeStore();
    const sendConfirmation = vi.fn().mockResolvedValue(true);
    const res = await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store, sendConfirmation });
    expect(sendConfirmation).toHaveBeenCalledWith("asha@example.com", { firstName: "Asha", guestCount: 2 });
    expect(res.body).toMatchObject({ ok: true, emailSent: true });
  });

  it("still confirms the RSVP when the email fails", async () => {
    const logError = vi.fn();
    const sendConfirmation = vi.fn().mockRejectedValue(new Error("boom"));
    const res = await handleRsvpSubmission(
      { body, rateLimitKey: "k" },
      { store: makeStore(), sendConfirmation, logError },
    );
    expect(res).toMatchObject({ status: 200, body: { ok: true, emailSent: false } });
    expect(logError).toHaveBeenCalledWith("email_failed");
  });

  it("copies the saved RSVP to the sheet with normalised details", async () => {
    const recordToSheet = vi.fn().mockResolvedValue(true);
    await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store: makeStore(), recordToSheet, now: () => NOW });
    expect(recordToSheet).toHaveBeenCalledWith({
      submittedAt: NOW.toISOString(),
      fullName: "Asha Rao",
      email: "asha@example.com",
      phone: "+919876543210",
      guestCount: 2,
    });
  });

  it("still confirms the RSVP when the sheet copy fails", async () => {
    const logError = vi.fn();
    const res = await handleRsvpSubmission(
      { body, rateLimitKey: "k" },
      { store: makeStore(), recordToSheet: vi.fn().mockRejectedValue(new Error("x")), logError },
    );
    expect(res.status).toBe(200);
    expect(logError).toHaveBeenCalledWith("sheet_failed");
  });

  it("does not email on a duplicate RSVP", async () => {
    const sendConfirmation = vi.fn().mockResolvedValue(true);
    const recordToSheet = vi.fn().mockResolvedValue(true);
    const res = await handleRsvpSubmission(
      { body, rateLimitKey: "k" },
      { store: makeStore({ createRsvp: vi.fn().mockResolvedValue("duplicate") }), sendConfirmation, recordToSheet },
    );
    expect(res.status).toBe(409);
    expect(sendConfirmation).not.toHaveBeenCalled();
    expect(recordToSheet).not.toHaveBeenCalled();
  });

  it("rejects invalid data without touching the database", async () => {
    const store = makeStore();
    const res = await handleRsvpSubmission(
      { body: { ...body, email: "nope", guestCount: "0", consent: false }, rateLimitKey: "k" },
      { store },
    );
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ ok: false, code: "validation" });
    if (res.body.ok === false && res.body.code === "validation") {
      expect(Object.keys(res.body.fieldErrors).sort()).toEqual(["consent", "email", "guestCount"]);
    }
    expect(store.hitRateLimit).not.toHaveBeenCalled();
    expect(store.createRsvp).not.toHaveBeenCalled();
  });

  it.each([null, "text", 42, [body]])("rejects a malformed body (%j)", async (bad) => {
    const store = makeStore();
    const res = await handleRsvpSubmission({ body: bad, rateLimitKey: "k" }, { store });
    expect(res.status).toBe(400);
    expect(store.createRsvp).not.toHaveBeenCalled();
  });

  it("returns the duplicate message without exposing or overwriting the existing RSVP", async () => {
    const store = makeStore({ createRsvp: vi.fn().mockResolvedValue("duplicate") });
    const res = await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store });
    expect(res).toEqual({
      status: 409,
      body: { ok: false, code: "duplicate", message: MESSAGES.duplicate },
    });
    expect(JSON.stringify(res.body)).not.toContain("asha");
  });

  it("reports when the optional attendance limit has been reached", async () => {
    const store = makeStore({ createRsvp: vi.fn().mockResolvedValue("capacity") });
    const res = await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: "capacity" });
  });

  it("returns a safe message when the database insert fails", async () => {
    const logError = vi.fn();
    const store = makeStore({
      createRsvp: vi.fn().mockRejectedValue(new Error('relation "rsvps" does not exist asha@example.com')),
    });
    const res = await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store, logError });

    expect(res).toEqual({
      status: 503,
      body: { ok: false, code: "unavailable", message: MESSAGES.unavailable },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/relation|rsvps|asha/);
    // Unsafe error text (could contain guest data) is never logged.
    expect(logError).toHaveBeenCalledWith("insert_failed");
  });

  it("logs safe store error codes", async () => {
    const logError = vi.fn();
    const store = makeStore({ createRsvp: vi.fn().mockRejectedValue(new Error("create_rsvp_rpc:PGRST202")) });
    await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store, logError });
    expect(logError).toHaveBeenCalledWith("insert_failed (create_rsvp_rpc:PGRST202)");
  });

  it("returns a safe message when the rate limiter is unavailable", async () => {
    const store = makeStore({ hitRateLimit: vi.fn().mockRejectedValue(new Error("down")) });
    const res = await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store });
    expect(res.status).toBe(503);
    expect(store.createRsvp).not.toHaveBeenCalled();
  });

  it("blocks callers over the rate limit", async () => {
    const store = makeStore({ hitRateLimit: vi.fn().mockResolvedValue(false) });
    const res = await handleRsvpSubmission({ body, rateLimitKey: "k" }, { store });
    expect(res).toEqual({
      status: 429,
      body: { ok: false, code: "rate_limited", message: MESSAGES.rateLimited },
    });
    expect(store.createRsvp).not.toHaveBeenCalled();
  });

  it("pretends to succeed for bots that fill the honeypot, but stores nothing", async () => {
    const store = makeStore();
    const res = await handleRsvpSubmission(
      { body: { ...body, website: "https://spam.example" }, rateLimitKey: "k" },
      { store },
    );
    expect(res.status).toBe(200);
    expect(store.hitRateLimit).not.toHaveBeenCalled();
    expect(store.createRsvp).not.toHaveBeenCalled();
  });
});
