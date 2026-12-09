import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  hitRateLimit: vi.fn(),
  createRsvp: vi.fn(),
}));

vi.mock("@/lib/supabase/rsvp-store", () => ({
  supabaseRsvpStore: store,
  rateLimitKeyFor: (ip: string | null) => `key:${ip}`,
}));

const sendConfirmationEmail = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email/send", () => ({ sendConfirmationEmail }));
const recordRsvpToSheet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/sheets/sync", () => ({ recordRsvpToSheet }));

const { POST } = await import("@/app/api/rsvp/route");

const valid = {
  fullName: "Ben Kumar",
  email: "ben@example.com",
  phoneCountry: "IN",
  phoneNumber: "9876543210",
  guestCount: 1,
  consent: true,
};

function post(body: unknown, headers: Record<string, string> = {}) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return POST(
    new Request("http://localhost/api/rsvp", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7, 10.0.0.1", ...headers },
      body: text,
    }),
  );
}

beforeEach(() => {
  store.hitRateLimit.mockReset().mockResolvedValue(true);
  store.createRsvp.mockReset().mockResolvedValue("created");
  sendConfirmationEmail.mockReset().mockResolvedValue(false);
  recordRsvpToSheet.mockReset().mockResolvedValue(false);
});

describe("POST /api/rsvp", () => {
  it("creates an RSVP and returns a no-store JSON response", async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ ok: true, firstName: "Ben", guestCount: 1, emailSent: false });
    expect(sendConfirmationEmail).toHaveBeenCalledWith(
      "ben@example.com",
      { firstName: "Ben", guestCount: 1 },
      expect.any(Function),
    );
    expect(store.hitRateLimit).toHaveBeenCalledWith("key:203.0.113.7");
  });

  it("maps a duplicate to 409", async () => {
    store.createRsvp.mockResolvedValue("duplicate");
    const res = await post(valid);
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe("duplicate");
  });

  it("maps a database failure to 503 without internals", async () => {
    store.createRsvp.mockRejectedValue(new Error("connection terminated"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await post(valid);
    const json = await res.json();
    expect(res.status).toBe(503);
    expect(JSON.stringify(json)).not.toContain("connection");
    // The log line contains an error code only, never guest details.
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0]?.[0])).not.toMatch(/ben|9876543210/i);
    errorSpy.mockRestore();
  });

  it("rejects invalid JSON", async () => {
    const res = await post("{not json");
    expect(res.status).toBe(400);
    expect(store.createRsvp).not.toHaveBeenCalled();
  });

  it("rejects non-JSON content types", async () => {
    const res = await post(valid, { "content-type": "text/plain" });
    expect(res.status).toBe(415);
  });

  it("rejects oversized bodies", async () => {
    const res = await post({ ...valid, fullName: "a".repeat(10_000) });
    expect(res.status).toBe(413);
    expect(store.createRsvp).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid data", async () => {
    const res = await post({ ...valid, phoneNumber: "123" });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.fieldErrors).toHaveProperty("phoneNumber");
  });
});
