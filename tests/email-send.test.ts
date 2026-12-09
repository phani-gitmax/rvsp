import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAddress, sendConfirmationEmail } from "@/lib/email/send";

const details = { firstName: "Asha", guestCount: 2 };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("parseAddress", () => {
  it("splits a display name from the address", () => {
    expect(parseAddress("DEEP Trust <events@deepindia.org>")).toEqual({ name: "DEEP Trust", email: "events@deepindia.org" });
    expect(parseAddress("events@deepindia.org")).toEqual({ email: "events@deepindia.org" });
  });
});

describe("sendConfirmationEmail", () => {
  it("does nothing until a key and sender are configured", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendConfirmationEmail("asha@example.com", details)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends through Brevo when BREVO_API_KEY is set", async () => {
    vi.stubEnv("BREVO_API_KEY", "test-key");
    vi.stubEnv("RSVP_EMAIL_FROM", "DEEP Trust <events@deepindia.org>");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendConfirmationEmail("asha@example.com", details)).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.headers["api-key"]).toBe("test-key");
    const body = JSON.parse(init.body);
    expect(body.sender).toEqual({ name: "DEEP Trust", email: "events@deepindia.org" });
    expect(body.to).toEqual([{ email: "asha@example.com" }]);
    expect(body.htmlContent).toContain("Hotel Daspalla");
  });

  it("logs only a status code when the provider rejects the email", async () => {
    vi.stubEnv("BREVO_API_KEY", "test-key");
    vi.stubEnv("RSVP_EMAIL_FROM", "events@deepindia.org");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 401 })));
    const logError = vi.fn();
    expect(await sendConfirmationEmail("asha@example.com", details, logError)).toBe(false);
    expect(logError).toHaveBeenCalledWith("email_failed (brevo_status_401)");
  });
});
