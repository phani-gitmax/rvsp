import { describe, expect, it } from "vitest";
import { MESSAGES, successMessage } from "@/lib/rsvp/messages";
import { getDirectionsUrl, getTimeDisplay, getVenueLines, eventConfig } from "@/config/event";

describe("successMessage", () => {
  it("uses the singular for one guest", () => {
    expect(successMessage("Asha", 1)).toBe(
      "Thank you, Asha! Your RSVP for DEEP Elevate 2026 is confirmed for 1 guest, including you. We look forward to welcoming you on 19 December.",
    );
  });

  it("uses the plural for several guests", () => {
    expect(successMessage("Asha", 3)).toContain("confirmed for 3 guests, including you.");
  });

  it("never claims a confirmation was sent", () => {
    expect(successMessage("Asha", 2)).not.toMatch(/email|whatsapp|sent/i);
  });
});

describe("messages and event config", () => {
  it("uses the exact duplicate wording", () => {
    expect(MESSAGES.duplicate).toBe(
      "If you have already submitted an RSVP, please contact Phani on +91 8169161478 to make changes.",
    );
  });

  it("falls back to a Maps search until a verified pin is configured", () => {
    expect(getDirectionsUrl()).toBe(
      "https://www.google.com/maps/search/?api=1&query=Hotel%20Daspalla%20Hyderabad",
    );
    expect(getDirectionsUrl({ ...eventConfig, venue: { ...eventConfig.venue, mapsPinUrl: "https://maps.app.goo.gl/x" } })).toBe(
      "https://maps.app.goo.gl/x",
    );
  });

  it("omits unconfirmed venue and time details", () => {
    expect(getVenueLines()).toEqual(["Hotel Daspalla, Hyderabad"]);
    expect(getTimeDisplay()).toBe("6:00 pm onwards IST");
  });

  it("spells Daspalla consistently", () => {
    expect(JSON.stringify(eventConfig)).not.toMatch(/dasapalla|daspala\b/i);
  });
});
