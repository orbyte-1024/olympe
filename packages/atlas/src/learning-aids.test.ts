import { describe, expect, it } from "vitest";
import { seedSigns } from "./curriculum";
import { getLearningAids } from "./learning-aids";

describe("getLearningAids", () => {
  it("offers slow motion and a text hint to a learner below the sign difficulty", () => {
    const sign = seedSigns.find((item) => item.id === "sign-sorry");
    if (sign === undefined) throw new Error("Missing seed sign.");

    expect(getLearningAids(sign, 1)).toEqual({
      slowMotion: true,
      textHint: sign.gestureDescription,
    });
  });

  it("removes extra help at or above the sign difficulty", () => {
    const sign = seedSigns.find((item) => item.id === "sign-sorry");
    if (sign === undefined) throw new Error("Missing seed sign.");

    expect(getLearningAids(sign, 2)).toEqual({
      slowMotion: false,
      textHint: null,
    });
  });

  it("shows a text hint but not slow motion for a dynamic gif", () => {
    const seed = seedSigns.find((item) => item.id === "sign-sorry");
    if (seed === undefined) throw new Error("Missing seed sign.");
    const sign = {
      ...seed,
      media: { ...seed.media, kind: "gif" as const },
    };

    expect(getLearningAids(sign, 1)).toEqual({
      slowMotion: false,
      textHint: sign.gestureDescription,
    });
  });

  it("rejects invalid learner levels", () => {
    const sign = seedSigns[0]!;
    expect(() => getLearningAids(sign, 0)).toThrow(RangeError);
    expect(() => getLearningAids(sign, 1.5)).toThrow(RangeError);
  });
});
