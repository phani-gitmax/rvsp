import { describe, expect, it } from "vitest";
import { buildConfirmationEmail } from "@/lib/email/template";

const SITE = "https://rvsp-eight.vercel.app/";

describe("buildConfirmationEmail", () => {
  it("includes the event details, directions and contact", () => {
    const { subject, html, text } = buildConfirmationEmail({ firstName: "Asha", guestCount: 2 }, SITE);
    expect(subject).toBe("You’re confirmed: DEEP Elevate 2026 · 19 December");
    for (const part of [text, html]) {
      expect(part).toContain("Saturday, 19 December 2026");
      expect(part).toContain("6:00 pm onwards IST");
      expect(part).toContain("Hotel Daspalla, Hyderabad");
      expect(part).toContain("https://maps.app.goo.gl/tRrTLB1LzLf3SZF67");
      expect(part).toContain("+91 8169161478");
      expect(part).toContain("2 guests");
    }
    expect(html).toContain('src="https://rvsp-eight.vercel.app/brand/deep-logo.png"');
  });

  it("uses singular wording for one guest", () => {
    const { text } = buildConfirmationEmail({ firstName: "Ben", guestCount: 1 }, SITE);
    expect(text).toContain("1 guest");
    expect(text).not.toContain("1 guests");
  });

  it("escapes the name in HTML", () => {
    const { html } = buildConfirmationEmail({ firstName: "<b>Eve</b>", guestCount: 1 }, SITE);
    expect(html).not.toContain("<b>Eve</b>");
    expect(html).toContain("&lt;b&gt;Eve&lt;/b&gt;");
  });
});
