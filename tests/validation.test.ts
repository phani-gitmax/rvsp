import { describe, expect, it } from "vitest";
import { getFirstName, validateRsvp } from "@/lib/rsvp/validation";

const valid = {
  fullName: "  Asha   Rao ",
  email: "  Asha.Rao@Example.COM ",
  phoneCountry: "IN",
  phoneNumber: "98765 43210",
  guestCount: "2",
  consent: true,
};

describe("validateRsvp", () => {
  it("accepts a valid RSVP and normalises every field", () => {
    const result = validateRsvp(valid);
    expect(result).toEqual({
      ok: true,
      data: {
        fullName: "Asha Rao",
        email: "asha.rao@example.com",
        phone: "+919876543210",
        guestCount: 2,
      },
    });
  });

  it("accepts international numbers with another country selected", () => {
    const result = validateRsvp({ ...valid, phoneCountry: "GB", phoneNumber: "07911 123456" });
    expect(result.ok && result.data.phone).toBe("+447911123456");
  });

  it("accepts a number typed with its own + prefix regardless of the selector", () => {
    const result = validateRsvp({ ...valid, phoneCountry: "IN", phoneNumber: "+1 415 555 2671" });
    expect(result.ok && result.data.phone).toBe("+14155552671");
  });

  it("defaults to India when no country is sent", () => {
    const result = validateRsvp({ ...valid, phoneCountry: undefined });
    expect(result.ok && result.data.phone).toBe("+919876543210");
  });

  it("accepts names in other scripts and with punctuation", () => {
    expect(validateRsvp({ ...valid, fullName: "Dr. Ananya D’Souza-Reddy" }).ok).toBe(true);
    expect(validateRsvp({ ...valid, fullName: "फणि कुमार" }).ok).toBe(true);
  });

  it("reports every missing field", () => {
    const result = validateRsvp({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(
        ["consent", "email", "fullName", "guestCount", "phoneNumber"].sort(),
      );
    }
  });

  it.each([
    ["fullName", "A"],
    ["fullName", "x".repeat(101)],
    ["fullName", "<script>"],
    ["fullName", "Robert'); DROP TABLE"],
    ["email", "not-an-email"],
    ["email", "a@b"],
    ["email", "a..b@example.com"],
    ["email", `${"a".repeat(65)}@example.com`],
    ["email", `a@${"b".repeat(250)}.com`],
    ["phoneNumber", "12345"],
    ["phoneNumber", "98765abc10"],
    ["phoneNumber", "9".repeat(40)],
    ["guestCount", "0"],
    ["guestCount", "-1"],
    ["guestCount", "1.5"],
    ["guestCount", "two"],
    ["guestCount", "21"],
    ["guestCount", ""],
  ])("rejects %s = %j", (field, value) => {
    const result = validateRsvp({ ...valid, [field]: value });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveProperty(field);
  });

  it("rejects an unknown country code", () => {
    const result = validateRsvp({ ...valid, phoneCountry: "XX" });
    expect(!result.ok && result.errors.phoneCountry).toBeTruthy();
  });

  it("requires explicit consent", () => {
    for (const consent of [false, undefined, "false", "", 1]) {
      const result = validateRsvp({ ...valid, consent });
      expect(!result.ok && result.errors.consent).toBeTruthy();
    }
  });

  it("accepts a numeric guest count", () => {
    expect(validateRsvp({ ...valid, guestCount: 3 }).ok).toBe(true);
    expect(validateRsvp({ ...valid, guestCount: 2.5 }).ok).toBe(false);
  });

  it("ignores non-object input", () => {
    expect(validateRsvp(null).ok).toBe(false);
    expect(validateRsvp("hello").ok).toBe(false);
  });
});

describe("getFirstName", () => {
  it("returns the first word", () => {
    expect(getFirstName("  Asha  Rao ")).toBe("Asha");
    expect(getFirstName("Phani")).toBe("Phani");
  });
});
