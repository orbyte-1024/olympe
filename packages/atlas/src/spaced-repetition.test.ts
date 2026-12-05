import { describe, expect, it } from "vitest";
import { createReviewItem, scheduleReview, selectReviews } from "./spaced-repetition";

describe("createReviewItem", () => {
  it("is due the next day", () => {
    const item = createReviewItem("sign-hello", "2026-12-05");
    expect(item).toEqual({
      signId: "sign-hello",
      dueAt: "2026-12-06",
      intervalDays: 1,
      ease: 2.5,
      reps: 0,
    });
  });

  it("crosses month boundaries", () => {
    expect(createReviewItem("sign-hello", "2026-12-31").dueAt).toBe("2027-01-01");
  });

  it("crosses a leap day", () => {
    expect(createReviewItem("sign-hello", "2028-02-28").dueAt).toBe("2028-02-29");
    expect(createReviewItem("sign-hello", "2028-02-29").dueAt).toBe("2028-03-01");
  });
});

describe("scheduleReview", () => {
  it("keeps a one day delay after the first passing grade", () => {
    const item = scheduleReview(createReviewItem("sign-hello", "2026-12-05"), 4, "2026-12-06");
    expect(item.reps).toBe(1);
    expect(item.intervalDays).toBe(1);
    expect(item.dueAt).toBe("2026-12-07");
    expect(item.ease).toBeCloseTo(2.6);
  });

  it("grows the interval by the ease factor afterwards", () => {
    let item = createReviewItem("sign-hello", "2026-12-05");
    item = scheduleReview(item, 4, "2026-12-06"); // reps 1, interval 1
    item = scheduleReview(item, 4, "2026-12-07"); // reps 2, interval ~3
    expect(item.reps).toBe(2);
    expect(item.intervalDays).toBe(3);
    item = scheduleReview(item, 4, "2026-12-10"); // reps 3, interval ~8
    expect(item.intervalDays).toBe(8);
  });

  it("resets the card after a failing grade", () => {
    let item = createReviewItem("sign-hello", "2026-12-05");
    item = scheduleReview(item, 5, "2026-12-06");
    item = scheduleReview(item, 5, "2026-12-07");
    const failed = scheduleReview(item, 1, "2026-12-10");
    expect(failed.reps).toBe(0);
    expect(failed.intervalDays).toBe(1);
    expect(failed.dueAt).toBe("2026-12-11");
    expect(failed.ease).toBeLessThan(item.ease);
  });

  it("treats grade 3 as a pass", () => {
    const item = scheduleReview(createReviewItem("sign-hello", "2026-12-05"), 3, "2026-12-06");
    expect(item.reps).toBe(1);
  });

  it("treats grade 2 as a failure", () => {
    const item = scheduleReview(createReviewItem("sign-hello", "2026-12-05"), 2, "2026-12-06");
    expect(item.reps).toBe(0);
  });

  it("never lets the ease factor drop below the floor", () => {
    let item = createReviewItem("sign-hello", "2026-12-05");
    for (let day = 0; day < 20; day += 1) {
      item = scheduleReview(item, 0, `2026-12-${String(5 + day).padStart(2, "0")}`);
    }
    expect(item.ease).toBeGreaterThanOrEqual(1.3);
  });

  it("never lets the ease factor exceed the ceiling", () => {
    let item = createReviewItem("sign-hello", "2026-12-05");
    // Six passing grades are enough to walk 2.5 up to the 3 ceiling.
    for (let day = 0; day < 6; day += 1) {
      item = scheduleReview(item, 5, `2026-12-${String(5 + day).padStart(2, "0")}`);
    }
    expect(item.ease).toBe(3);
    // One more pass must not push it any further.
    const next = scheduleReview(item, 5, "2026-12-11");
    expect(next.ease).toBe(3);
    expect(next.ease).toBeLessThanOrEqual(3);
  });

  it("does not mutate the input card", () => {
    const item = createReviewItem("sign-hello", "2026-12-05");
    const snapshot = { ...item };
    scheduleReview(item, 5, "2026-12-06");
    expect(item).toEqual(snapshot);
  });
});

describe("selectReviews", () => {
  const queue = [
    { signId: "sign-b", dueAt: "2026-12-05", intervalDays: 1, ease: 2.5, reps: 1 },
    { signId: "sign-a", dueAt: "2026-12-05", intervalDays: 1, ease: 2.5, reps: 1 },
    { signId: "sign-c", dueAt: "2026-12-08", intervalDays: 3, ease: 2.5, reps: 2 },
    { signId: "sign-d", dueAt: "2026-12-01", intervalDays: 1, ease: 2.5, reps: 1 },
  ];

  it("returns only the cards due on that day or earlier", () => {
    const selected = selectReviews(queue, "2026-12-05");
    expect(selected.map((item) => item.signId)).toEqual(["sign-d", "sign-a", "sign-b"]);
  });

  it("orders the due cards by day then by sign id", () => {
    const selected = selectReviews(queue, "2026-12-10");
    expect(selected.map((item) => item.signId)).toEqual([
      "sign-d",
      "sign-a",
      "sign-b",
      "sign-c",
    ]);
  });

  it("respects the limit", () => {
    expect(selectReviews(queue, "2026-12-10", 2).map((item) => item.signId)).toEqual([
      "sign-d",
      "sign-a",
    ]);
  });

  it("returns nothing before the first card is due", () => {
    expect(selectReviews(queue, "2026-11-30")).toEqual([]);
  });

  it("returns an empty list for an empty queue", () => {
    expect(selectReviews([], "2026-12-05")).toEqual([]);
  });
});
