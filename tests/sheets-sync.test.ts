import { afterEach, describe, expect, it, vi } from "vitest";
import { formatIst, recordRsvpToSheet } from "@/lib/sheets/sync";

const row = {
  submittedAt: "2026-12-09T06:25:00.000Z",
  fullName: "Asha Rao",
  email: "asha@example.com",
  phone: "+919876543210",
  guestCount: 2,
};
const URL = "https://script.google.com/macros/s/abc/exec";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("recordRsvpToSheet", () => {
  it("formats the time in IST", () => {
    expect(formatIst(row.submittedAt)).toMatch(/9 Dec 2026, 11:55\s?am/i);
  });

  it("does nothing until configured", async () => {
    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await recordRsvpToSheet(row)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts the row with the shared secret", async () => {
    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_URL", URL);
    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_SECRET", "s3cret");
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await recordRsvpToSheet(row)).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(URL);
    expect(JSON.parse(init.body)).toMatchObject({
      secret: "s3cret",
      event: "elevate-2026",
      fullName: "Asha Rao",
      phone: "+919876543210",
      guestCount: 2,
    });
  });

  it("refuses non-Google URLs and logs only codes on failure", async () => {
    const logError = vi.fn();
    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_SECRET", "s3cret");
    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_URL", "https://evil.example/x");
    vi.stubGlobal("fetch", vi.fn());
    expect(await recordRsvpToSheet(row, logError)).toBe(false);
    expect(logError).toHaveBeenCalledWith("sheet_failed (bad_url)");

    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_URL", URL);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: false, error: "unauthorised" })));
    expect(await recordRsvpToSheet(row, logError)).toBe(false);
    expect(logError).toHaveBeenCalledWith("sheet_failed (unauthorised)");
  });
});
