import { describe, expect, it } from "vitest";
import { isProfileOn, toggleProfile } from "./accessibility-profiles";
import type { Preferences } from "./preferences";

const base: Preferences = { textSize: "m", contrast: false, reduceMotion: false, dyslexiaFont: false, palette: "neutral" };

describe("accessibility profiles", () => {
  it("applies a profile's settings and reads it as on", () => {
    const patch = toggleProfile(base, "lowVision");
    expect(patch).toEqual({ textSize: "l", contrast: true });
    expect(isProfileOn({ ...base, ...patch }, "lowVision")).toBe(true);
  });

  it("is on when the settings match, even if set by hand, and off when one differs", () => {
    expect(isProfileOn({ ...base, dyslexiaFont: true }, "dyslexia")).toBe(true);
    expect(isProfileOn({ ...base, textSize: "l" }, "lowVision")).toBe(false);
  });

  it("turns off by restoring only its own settings to default", () => {
    const current: Preferences = { ...base, textSize: "l", contrast: true, palette: "tritanopia" };
    expect(toggleProfile(current, "lowVision")).toEqual({ textSize: "m", contrast: false });
  });
});
