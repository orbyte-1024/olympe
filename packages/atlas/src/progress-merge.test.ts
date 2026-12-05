import { describe, expect, it } from "vitest";
import { userAtlasProgressSchema, type UserAtlasProgress } from "@olympe/contracts";
import { mergeAtlasProgress } from "./progress-merge";

function progress(overrides: Partial<UserAtlasProgress> = {}): UserAtlasProgress {
  return {
    xp: 0,
    level: 1,
    streak: { current: 0, longest: 0, lastCompletedDate: null },
    completedLessonIds: [],
    mastery: {},
    reviewQueue: [],
    ...overrides,
  };
}

describe("mergeAtlasProgress", () => {
  it("merges monotonic progress and keeps the earliest due review", () => {
    const local = progress({
      xp: 250,
      level: 3,
      completedLessonIds: ["lesson-b"],
      mastery: { hello: 0.5, goodbye: 0.25 },
      reviewQueue: [
        {
          signId: "hello",
          dueAt: "2026-12-10",
          intervalDays: 5,
          ease: 2.6,
          reps: 3,
        },
      ],
    });
    const remote = progress({
      xp: 150,
      level: 2,
      completedLessonIds: ["lesson-a", "lesson-b"],
      mastery: { hello: 0.75, thankYou: 0.25 },
      reviewQueue: [
        {
          signId: "hello",
          dueAt: "2026-12-07",
          intervalDays: 2,
          ease: 2.4,
          reps: 1,
        },
        {
          signId: "thankYou",
          dueAt: "2026-12-08",
          intervalDays: 1,
          ease: 2.5,
          reps: 0,
        },
      ],
    });

    const merged = mergeAtlasProgress(local, remote);

    expect(merged.xp).toBe(250);
    expect(merged.level).toBe(3);
    expect(merged.completedLessonIds).toEqual(["lesson-a", "lesson-b"]);
    expect(merged.mastery).toEqual({
      goodbye: 0.25,
      hello: 0.75,
      thankYou: 0.25,
    });
    expect(merged.reviewQueue).toEqual([
      remote.reviewQueue[0],
      remote.reviewQueue[1],
    ]);
    expect(userAtlasProgressSchema.safeParse(merged).success).toBe(true);
  });

  it("uses the most recent coherent streak and preserves the longest run", () => {
    const local = progress({
      streak: {
        current: 2,
        longest: 8,
        lastCompletedDate: "2026-12-05",
      },
    });
    const remote = progress({
      streak: {
        current: 3,
        longest: 4,
        lastCompletedDate: "2026-12-07",
      },
    });

    expect(mergeAtlasProgress(local, remote).streak).toEqual({
      current: 3,
      longest: 8,
      lastCompletedDate: "2026-12-07",
    });
  });

  it("is deterministic and commutative for conflicting snapshots", () => {
    const local = progress({
      completedLessonIds: ["lesson-z"],
      mastery: { hello: 0.25 },
      reviewQueue: [
        {
          signId: "hello",
          dueAt: "2026-12-08",
          intervalDays: 2,
          ease: 2.5,
          reps: 1,
        },
      ],
    });
    const remote = progress({
      completedLessonIds: ["lesson-a"],
      mastery: { hello: 0.75 },
      reviewQueue: [
        {
          signId: "hello",
          dueAt: "2026-12-08",
          intervalDays: 2,
          ease: 2.5,
          reps: 1,
        },
      ],
    });

    expect(mergeAtlasProgress(local, remote)).toEqual(
      mergeAtlasProgress(remote, local),
    );
  });

  it("chooses the larger streak when both snapshots completed on the same day", () => {
    const local = progress({
      streak: {
        current: 2,
        longest: 3,
        lastCompletedDate: "2026-12-05",
      },
    });
    const remote = progress({
      streak: {
        current: 4,
        longest: 4,
        lastCompletedDate: "2026-12-05",
      },
    });

    expect(mergeAtlasProgress(local, remote).streak).toEqual({
      current: 4,
      longest: 4,
      lastCompletedDate: "2026-12-05",
    });
  });
});
