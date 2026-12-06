import { describe, expect, it } from "vitest";
import { DEFAULT_SUBTITLE_PREFS, frameStyle, lineStyle, parseSubtitlePrefs, worstContrast } from "./subtitle-style";

describe("subtitle appearance", () => {
  it("keeps valid saved preferences and replaces anything else with the default", () => {
    const saved = { fontScale: 150, textColor: "#FFFF00", backgroundColor: "#1a1a1a", backgroundOpacity: 0.5, position: "top", align: "left" };
    expect(parseSubtitlePrefs(saved)).toEqual({ ...saved, textColor: "#ffff00" });
    expect(parseSubtitlePrefs(undefined)).toEqual(DEFAULT_SUBTITLE_PREFS);
    expect(
      parseSubtitlePrefs({ fontScale: 9000, textColor: "red; display:none", backgroundColor: "url(x)", backgroundOpacity: -1, position: "side", align: 3 }),
    ).toEqual({ ...DEFAULT_SUBTITLE_PREFS, fontScale: 200, backgroundOpacity: 0 });
    expect(parseSubtitlePrefs({ fontScale: Number.NaN }).fontScale).toBe(100);
  });

  it("measures contrast against the worst frame the background can sit on", () => {
    expect(worstContrast(DEFAULT_SUBTITLE_PREFS)).toBeGreaterThan(10);
    expect(worstContrast({ ...DEFAULT_SUBTITLE_PREFS, backgroundOpacity: 1 })).toBeCloseTo(21);
    // A see-through box over a white frame leaves white text unreadable.
    expect(worstContrast({ ...DEFAULT_SUBTITLE_PREFS, backgroundOpacity: 0 })).toBeCloseTo(1);
    expect(worstContrast({ ...DEFAULT_SUBTITLE_PREFS, textColor: "#555555", backgroundOpacity: 1 })).toBeLessThan(4.5);
  });

  it("checks the complete luminance range produced by a translucent background", () => {
    const prefs = { ...DEFAULT_SUBTITLE_PREFS, textColor: "#767676", backgroundColor: "#ffffff", backgroundOpacity: 0.5 };
    expect(worstContrast(prefs)).toBeLessThan(4.5);
    expect(worstContrast({ ...prefs, backgroundOpacity: 1 })).toBeGreaterThan(4.5);
    expect(worstContrast({ ...prefs, backgroundOpacity: 0 })).toBeLessThan(4.5);
    expect(worstContrast({ ...prefs, textColor: "#000000", backgroundOpacity: 0.5 })).toBeGreaterThan(4.5);
  });

  it("turns preferences into the caption's style and placement", () => {
    const prefs = { ...DEFAULT_SUBTITLE_PREFS, fontScale: 150, backgroundColor: "#102030", backgroundOpacity: 0.4, align: "right" as const, position: "top" as const };
    expect(lineStyle(prefs, 20)).toMatchObject({ fontSize: "30px", color: "#ffffff", backgroundColor: "rgba(16, 32, 48, 0.4)", textAlign: "right" });
    expect(frameStyle(prefs)).toEqual({ justifyContent: "flex-start", alignItems: "flex-end" });
  });
});
