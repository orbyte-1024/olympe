import { describe, expect, it } from "vitest";
import {
  AccessibilityPreferencesSchema,
  defaultAccessibilityPreferences,
  sanitizeAccessibilityPreferences,
  toAccessibilityDirectives,
} from "./index";

describe("AccessibilityPreferencesSchema", () => {
  it("accepts only known non-identifying preference values", () => {
    expect(
      AccessibilityPreferencesSchema.parse({
        vision: "blind",
        hearing: "deaf",
        motor: "limited-mobility",
        cognitive: "simplified-language",
        preferredLocale: "mg",
        simplificationLevel: "very-simple",
      }),
    ).toEqual({
      vision: "blind",
      hearing: "deaf",
      motor: "limited-mobility",
      cognitive: "simplified-language",
      preferredLocale: "mg",
      simplificationLevel: "very-simple",
    });
  });

  it("rejects unknown fields", () => {
    expect(() =>
      AccessibilityPreferencesSchema.parse({
        vision: "none",
        hearing: "none",
        motor: "none",
        cognitive: "none",
        preferredLocale: "fr",
        simplificationLevel: "standard",
        fullName: "Alice",
      }),
    ).toThrow();
  });
});

describe("sanitizeAccessibilityPreferences", () => {
  it("drops sensitive and unknown fields and keeps safe preferences", () => {
    const sanitized = sanitizeAccessibilityPreferences({
      vision: "low-vision",
      preferredLocale: "en",
      fullName: "Alice Doe",
      email: "alice@example.com",
      phone: "+2610000000",
      healthDiagnosis: "dyslexia",
      medicalCondition: "autism",
      freeformNote: "Needs help with reading long medical words.",
      random: { nested: "value" },
    });

    expect(sanitized).toEqual({
      ...defaultAccessibilityPreferences(),
      vision: "low-vision",
      preferredLocale: "en",
    });
  });

  it("keeps valid preferences when another field is unknown or invalid", () => {
    expect(
      sanitizeAccessibilityPreferences({ vision: "blind", city: "Antananarivo", hearing: "loud", preferredLocale: "mg" }),
    ).toEqual({ ...defaultAccessibilityPreferences(), vision: "blind", preferredLocale: "mg" });
  });

  it("falls back to safe defaults for invalid input", () => {
    expect(sanitizeAccessibilityPreferences("not-an-object")).toEqual(defaultAccessibilityPreferences());
    expect(sanitizeAccessibilityPreferences({ preferredLocale: "xx" })).toEqual(defaultAccessibilityPreferences());
  });
});

describe("toAccessibilityDirectives", () => {
  it("returns abstract directives without leaking sensitive input", () => {
    const input = {
      vision: "blind",
      cognitive: "simplified-language",
      preferredLocale: "fr",
      simplificationLevel: "simple",
      fullName: "Alice Doe",
      email: "alice@example.com",
      diagnosis: "visual impairment",
      notes: "Uses screen reader at home.",
    };

    const result = toAccessibilityDirectives(input);
    const serialized = JSON.stringify(result).toLowerCase();

    expect(result.locale).toBe("fr");
    expect(result.simplificationLevel).toBe("simple");
    expect(result.directives.join(" ")).toMatch(/visual elements/i);
    expect(result.directives.join(" ")).toMatch(/plain language/i);
    expect(result.directives.join(" ")).toMatch(/french/i);

    expect(serialized).not.toContain("alice");
    expect(serialized).not.toContain("example.com");
    expect(serialized).not.toContain("diagnos");
    expect(serialized).not.toContain("screen reader at home");
    expect(serialized).not.toContain("visual impairment");
    expect(serialized).not.toContain("medical");
  });

  it("emits only locale guidance for default preferences", () => {
    expect(toAccessibilityDirectives({})).toEqual({
      locale: "fr",
      simplificationLevel: "standard",
      directives: ["Reply in French unless the user explicitly asks for another language."],
    });
  });
});
