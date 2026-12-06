import { describe, expect, it } from "vitest";
import { atlasCurriculum } from "./curriculum";
import { emptyStreak } from "./streak";
import {
  isLessonUnlocked,
  lessonState,
  masteryOf,
  selectLessonSigns,
  selectProductionSigns,
} from "./progression";
import type { UserAtlasProgress } from "@olympe/contracts";

function freshProgress(overrides: Partial<UserAtlasProgress> = {}): UserAtlasProgress {
  return {
    xp: 0,
    level: 1,
    streak: emptyStreak(),
    completedLessonIds: [],
    mastery: {},
    reviewQueue: [],
    ...overrides,
  };
}

function lesson(id: string) {
  const found = atlasCurriculum.lessons.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error(`Unknown lesson "${id}".`);
  }
  return found;
}

describe("selectProductionSigns", () => {
  it("includes every seed sign because all are validated", () => {
    const result = selectProductionSigns(atlasCurriculum.signs);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((sign) => sign.validatedBySigner && sign.status === "validated")).toBe(true);
  });

  it("keeps only signs validated by a signer", () => {
    const signs = [
      { ...atlasCurriculum.signs[0]!, id: "a", validatedBySigner: true, status: "validated" as const },
      { ...atlasCurriculum.signs[1]!, id: "b", validatedBySigner: false, status: "draft" as const },
      { ...atlasCurriculum.signs[2]!, id: "c", validatedBySigner: true, status: "validated" as const },
    ];
    expect(selectProductionSigns(signs).map((sign) => sign.id)).toEqual(["a", "c"]);
  });

  it("drops a sign marked validated without a signer", () => {
    const sign = {
      ...atlasCurriculum.signs[0]!,
      id: "x",
      validatedBySigner: false,
      status: "validated" as const,
    };
    expect(selectProductionSigns([sign])).toEqual([]);
  });
});

describe("selectLessonSigns", () => {
  it("returns lesson signs once they are validated", () => {
    const signs = selectLessonSigns(atlasCurriculum, lesson("lesson-greetings-1"));
    expect(signs.map((sign) => sign.id)).toEqual([
      "sign-hello",
      "sign-thank-you",
      "sign-goodbye",
    ]);
  });

  it("keeps lesson order once signs are validated", () => {
    const validated = atlasCurriculum.signs.map((sign) => ({
      ...sign,
      validatedBySigner: true,
      status: "validated" as const,
    }));
    const curriculum = { ...atlasCurriculum, signs: validated };
    const signs = selectLessonSigns(curriculum, lesson("lesson-greetings-1"));
    expect(signs.map((sign) => sign.id)).toEqual([
      "sign-hello",
      "sign-thank-you",
      "sign-goodbye",
    ]);
  });
});

describe("masteryOf", () => {
  it("is zero when no sign is known", () => {
    expect(masteryOf(freshProgress(), ["sign-hello"])).toBe(0);
  });

  it("averages the known signs only", () => {
    const progress = freshProgress({ mastery: { "sign-hello": 1, "sign-goodbye": 0 } });
    expect(masteryOf(progress, ["sign-hello", "sign-thank-you", "sign-goodbye"])).toBeCloseTo(
      1 / 3,
    );
  });

  it("is zero for an empty sign list", () => {
    expect(masteryOf(freshProgress(), [])).toBe(0);
  });
});

describe("isLessonUnlocked", () => {
  it("opens the first lesson", () => {
    expect(
      isLessonUnlocked(atlasCurriculum, freshProgress(), lesson("lesson-greetings-1")),
    ).toBe(true);
  });

  it("locks every later lesson at the start", () => {
    const progress = freshProgress();
    for (const item of atlasCurriculum.lessons) {
      if (item.unlockRule.type === "start") continue;
      expect(isLessonUnlocked(atlasCurriculum, progress, item)).toBe(false);
    }
  });

  it("unlocks once the prerequisite lesson is completed", () => {
    const progress = freshProgress({ completedLessonIds: ["lesson-greetings-1"] });
    expect(
      isLessonUnlocked(atlasCurriculum, progress, lesson("lesson-greetings-2")),
    ).toBe(true);
    // The next track still waits on the rest of the first track.
    expect(
      isLessonUnlocked(atlasCurriculum, progress, lesson("lesson-daily-1")),
    ).toBe(false);
  });

  it("unlocks a new track once the previous track is finished", () => {
    const progress = freshProgress({
      completedLessonIds: ["lesson-greetings-1", "lesson-greetings-2"],
    });
    expect(isLessonUnlocked(atlasCurriculum, progress, lesson("lesson-daily-1"))).toBe(true);
  });

  it("enforces the mastery rule of the last lesson", () => {
    const progress = freshProgress({
      completedLessonIds: [
        "lesson-greetings-1",
        "lesson-greetings-2",
        "lesson-daily-1",
        "lesson-daily-2",
        "lesson-emergencies-1",
      ],
      mastery: { "sign-help": 1, "sign-doctor": 1 },
    });
    const last = lesson("lesson-emergencies-2");
    expect(isLessonUnlocked(atlasCurriculum, progress, last)).toBe(true);

    const notEnough = freshProgress({
      completedLessonIds: progress.completedLessonIds,
      mastery: { "sign-help": 1, "sign-doctor": 0 },
    });
    expect(isLessonUnlocked(atlasCurriculum, notEnough, last)).toBe(false);
  });

  it("stays locked when mastery is unknown even with the prerequisite done", () => {
    const progress = freshProgress({
      completedLessonIds: [
        "lesson-greetings-1",
        "lesson-greetings-2",
        "lesson-daily-1",
        "lesson-daily-2",
        "lesson-emergencies-1",
      ],
    });
    expect(isLessonUnlocked(atlasCurriculum, progress, lesson("lesson-emergencies-2"))).toBe(
      false,
    );
  });
});

describe("lessonState", () => {
  it("reports the whole path as locked at the start", () => {
    const progress = freshProgress();
    expect(lessonState(atlasCurriculum, progress, lesson("lesson-greetings-1"))).toBe(
      "available",
    );
    expect(lessonState(atlasCurriculum, progress, lesson("lesson-greetings-2"))).toBe("locked");
  });

  it("reports a lesson as completed once it is finished", () => {
    const progress = freshProgress({ completedLessonIds: ["lesson-greetings-1"] });
    expect(lessonState(atlasCurriculum, progress, lesson("lesson-greetings-1"))).toBe(
      "completed",
    );
  });

  it("reports a lesson as in progress once a sign has mastery", () => {
    const progress = freshProgress({ mastery: { "sign-hello": 0.4 } });
    expect(lessonState(atlasCurriculum, progress, lesson("lesson-greetings-1"))).toBe(
      "in-progress",
    );
  });

  it("prefers completed over in progress", () => {
    const progress = freshProgress({
      completedLessonIds: ["lesson-greetings-1"],
      mastery: { "sign-hello": 0.4 },
    });
    expect(lessonState(atlasCurriculum, progress, lesson("lesson-greetings-1"))).toBe(
      "completed",
    );
  });
});
