import { describe, expect, it } from "vitest";
import { isLocale, negotiateLocale } from "./locale";

describe("negotiateLocale", () => {
  it("falls back to French without a header", () => {
    expect(negotiateLocale(null)).toBe("fr");
    expect(negotiateLocale("")).toBe("fr");
  });

  it("matches region variants on their base language", () => {
    expect(negotiateLocale("en-US,en;q=0.9")).toBe("en");
    expect(negotiateLocale("mg-MG")).toBe("mg");
  });

  it("honours q-weights over order and skips unsupported languages", () => {
    expect(negotiateLocale("de-DE,en;q=0.5,mg;q=0.8")).toBe("mg");
    expect(negotiateLocale("es,de")).toBe("fr");
    expect(negotiateLocale("en;q=0,fr;q=0.1")).toBe("fr");
  });
});

describe("isLocale", () => {
  it("accepts only supported locales", () => {
    expect(isLocale("mg")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
