import { describe, expect, it } from "vitest";
import { calculateXp, levelForXp, xpForLevel } from "./xp";

describe("calculateXp", () => {
  it("is deterministic for the same round", () => {
    const input = { correctAnswers: 4, totalAnswers: 5, difficulty: 2 as const };
    expect(calculateXp(input)).toBe(calculateXp(input));
  });

  it("returns zero when nothing was answered", () => {
    expect(calculateXp({ correctAnswers: 0, totalAnswers: 0, difficulty: 1 })).toBe(0);
  });

  it("returns zero when every answer was wrong", () => {
    expect(calculateXp({ correctAnswers: 0, totalAnswers: 4, difficulty: 3 })).toBe(0);
  });

  it("returns zero when correct exceeds total", () => {
    expect(calculateXp({ correctAnswers: 5, totalAnswers: 4, difficulty: 1 })).toBe(0);
  });

  it("returns zero below the minimal accuracy", () => {
    // 1/5 = 0.2, under the 0.25 threshold.
    expect(calculateXp({ correctAnswers: 1, totalAnswers: 5, difficulty: 3 })).toBe(0);
  });

  it("awards more XP for a higher accuracy", () => {
    const easy = { difficulty: 1 as const, totalAnswers: 4 };
    const low = calculateXp({ ...easy, correctAnswers: 3 });
    const high = calculateXp({ ...easy, correctAnswers: 4 });
    expect(high).toBeGreaterThan(low);
  });

  it("awards more XP for a higher difficulty", () => {
    const round = { correctAnswers: 3, totalAnswers: 4 };
    const level1 = calculateXp({ ...round, difficulty: 1 });
    const level3 = calculateXp({ ...round, difficulty: 3 });
    expect(level3).toBeGreaterThan(level1);
  });

  it("grants a bonus for a perfect round of several answers", () => {
    const perfect = calculateXp({ correctAnswers: 4, totalAnswers: 4, difficulty: 1 });
    const threeOfFour = calculateXp({ correctAnswers: 3, totalAnswers: 4, difficulty: 1 });
    expect(perfect).toBeGreaterThan(threeOfFour);
  });

  it("does not grant the perfect bonus for a single answer round", () => {
    // A one answer round is trivially perfect and must not be over-rewarded.
    const single = calculateXp({ correctAnswers: 1, totalAnswers: 1, difficulty: 1 });
    const oneOfTwo = calculateXp({ correctAnswers: 1, totalAnswers: 2, difficulty: 1 });
    expect(single).toBeGreaterThanOrEqual(oneOfTwo);
    expect(single).toBeLessThan(
      calculateXp({ correctAnswers: 2, totalAnswers: 2, difficulty: 1 }),
    );
  });
});

describe("levels", () => {
  it("starts at level 1 with 0 XP", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(levelForXp(0)).toBe(1);
  });

  it("requires strictly more XP for each level", () => {
    for (let level = 1; level < 10; level += 1) {
      expect(xpForLevel(level + 1)).toBeGreaterThan(xpForLevel(level));
    }
  });

  it("round trips XP to level and back", () => {
    for (let level = 1; level < 20; level += 1) {
      expect(levelForXp(xpForLevel(level))).toBe(level);
      // One XP below the next threshold must stay on the current level.
      expect(levelForXp(xpForLevel(level + 1) - 1)).toBe(level);
    }
  });

  it("rejects a level below 1", () => {
    expect(() => xpForLevel(0)).toThrow(RangeError);
    expect(() => xpForLevel(1.5)).toThrow(RangeError);
  });

  it("rejects a negative XP", () => {
    expect(() => levelForXp(-1)).toThrow(RangeError);
  });
});
