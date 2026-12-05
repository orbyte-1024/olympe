import { describe, expect, it } from "vitest";
import { emptyStreak, updateStreak } from "./streak";

describe("updateStreak", () => {
  it("starts from an empty streak", () => {
    expect(emptyStreak()).toEqual({ current: 0, longest: 0, lastCompletedDate: null });
  });

  it("starts a streak at one on the first completion", () => {
    const streak = updateStreak(emptyStreak(), "2026-12-05");
    expect(streak).toEqual({
      current: 1,
      longest: 1,
      lastCompletedDate: "2026-12-05",
    });
  });

  it("is idempotent for the same day", () => {
    const first = updateStreak(emptyStreak(), "2026-12-05");
    const second = updateStreak(first, "2026-12-05");
    expect(second).toEqual(first);
    expect(second.current).toBe(1);
  });

  it("increments on consecutive days", () => {
    let streak = updateStreak(emptyStreak(), "2026-12-05");
    streak = updateStreak(streak, "2026-12-06");
    streak = updateStreak(streak, "2026-12-07");
    expect(streak.current).toBe(3);
    expect(streak.longest).toBe(3);
    expect(streak.lastCompletedDate).toBe("2026-12-07");
  });

  it("resets to one after a gap while keeping the longest streak", () => {
    let streak = updateStreak(emptyStreak(), "2026-12-05");
    streak = updateStreak(streak, "2026-12-06");
    streak = updateStreak(streak, "2026-12-09");
    expect(streak.current).toBe(1);
    expect(streak.longest).toBe(2);
    expect(streak.lastCompletedDate).toBe("2026-12-09");
  });

  it("never lowers the longest streak", () => {
    let streak = emptyStreak();
    for (const day of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]) {
      streak = updateStreak(streak, day);
    }
    streak = updateStreak(streak, "2026-12-10");
    expect(streak.current).toBe(1);
    expect(streak.longest).toBe(4);
  });

  it("crosses month and year boundaries", () => {
    let streak = updateStreak(emptyStreak(), "2026-12-31");
    streak = updateStreak(streak, "2027-01-01");
    expect(streak.current).toBe(2);
    expect(streak.longest).toBe(2);
  });

  it("crosses a leap day", () => {
    let streak = updateStreak(emptyStreak(), "2028-02-28");
    streak = updateStreak(streak, "2028-02-29");
    streak = updateStreak(streak, "2028-03-01");
    expect(streak.current).toBe(3);
    expect(streak.longest).toBe(3);
  });

  it("does not mutate the input streak", () => {
    const before = updateStreak(emptyStreak(), "2026-12-05");
    const snapshot = { ...before };
    updateStreak(before, "2026-12-06");
    expect(before).toEqual(snapshot);
  });
});
