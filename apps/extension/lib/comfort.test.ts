// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { applyComfort, DEFAULT_COMFORT, parseComfort, resetComfort, STYLE_ID } from "./comfort";

const root = () => document.documentElement;
const olympeAttributes = () => root().getAttributeNames().filter((name) => name.startsWith("data-olympe-"));

describe("reading comfort engine", () => {
  beforeEach(() => resetComfort(document));

  it("applies every setting as scoped attributes and one style element", () => {
    applyComfort(document, { textSize: "large", contrast: "high-contrast", readableFont: true });

    expect(root().getAttribute("data-olympe-text")).toBe("large");
    expect(root().getAttribute("data-olympe-contrast")).toBe("high-contrast");
    expect(root().getAttribute("data-olympe-font")).toBe("readable");
    expect(document.querySelectorAll(`#${STYLE_ID}`)).toHaveLength(1);
    expect(document.getElementById(STYLE_ID)?.textContent).not.toContain("animation-duration");
  });

  it("updates in place without duplicating the style", () => {
    applyComfort(document, { ...DEFAULT_COMFORT, textSize: "large", readableFont: true });
    applyComfort(document, { ...DEFAULT_COMFORT, textSize: "extra-large", contrast: "soft-sepia" });

    expect(root().getAttribute("data-olympe-text")).toBe("extra-large");
    expect(root().getAttribute("data-olympe-contrast")).toBe("soft-sepia");
    expect(root().hasAttribute("data-olympe-font")).toBe(false);
    expect(document.querySelectorAll(`#${STYLE_ID}`)).toHaveLength(1);
  });

  it("restores the page completely on reset or default profile", () => {
    root().setAttribute("data-theme", "site-owned");
    applyComfort(document, { textSize: "large", contrast: "high-contrast", readableFont: true });
    resetComfort(document);
    expect(olympeAttributes()).toEqual([]);
    expect(document.getElementById(STYLE_ID)).toBeNull();
    expect(root().getAttribute("data-theme")).toBe("site-owned");

    applyComfort(document, { ...DEFAULT_COMFORT, readableFont: true });
    applyComfort(document, DEFAULT_COMFORT);
    expect(olympeAttributes()).toEqual([]);
    expect(document.getElementById(STYLE_ID)).toBeNull();
  });

  it("falls back to defaults for untrusted stored values", () => {
    expect(parseComfort(undefined)).toEqual(DEFAULT_COMFORT);
    expect(parseComfort({ textSize: "huge", contrast: 1, readableFont: "yes" })).toEqual(DEFAULT_COMFORT);
  });

  it("drops the removed reduce-motion setting saved by older versions", () => {
    const legacy = { textSize: "large", contrast: "soft-sepia", readableFont: true, reduceMotion: true };
    expect(parseComfort(legacy)).toEqual({ textSize: "large", contrast: "soft-sepia", readableFont: true });
    applyComfort(document, parseComfort(legacy));
    expect(root().hasAttribute("data-olympe-motion")).toBe(false);
  });
});
