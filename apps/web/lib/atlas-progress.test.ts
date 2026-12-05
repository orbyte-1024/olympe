import { describe, expect, it } from "vitest";
import type { AtlasCurriculum, AtlasLesson, UserAtlasProgress } from "@olympe/contracts";
import { userAtlasProgressSchema } from "@olympe/contracts";
import { atlasCurriculum, createLessonSession, answerExercise } from "@olympe/atlas";
import {
  ATLAS_PROGRESS_STORAGE_KEY,
  computeLessonCompletion,
  initialProgress,
  sanitizeStoredSnapshot,
  todayIsoDay,
  useAtlasProgress,
} from "./atlas-progress";

function lesson(id: string): AtlasLesson {
  const found = atlasCurriculum.lessons.find((item) => item.id === id);
  if (found === undefined) throw new Error(`Unknown lesson "${id}".`);
  return found;
}

/** Session where every exercise of the lesson was answered correctly. */
function perfectSession(curriculum: AtlasCurriculum, target: AtlasLesson) {
  let session = createLessonSession(target.id);
  for (const exerciseId of target.exerciseIds) {
    const exercise = curriculum.exercises.find((item) => item.id === exerciseId);
    if (exercise === undefined) throw new Error(`Unknown exercise "${exerciseId}".`);
    session = answerExercise(
      session,
      exerciseId,
      exercise.type === "match-pairs"
        ? "all-pairs-matched"
        : exercise.correctChoiceId,
      true,
    );
  }
  return session;
}

describe("initialProgress", () => {
  it("matches the shared progress schema", () => {
    expect(userAtlasProgressSchema.safeParse(initialProgress()).success).toBe(true);
  });

  it("is empty", () => {
    const progress = initialProgress();
    expect(progress.xp).toBe(0);
    expect(progress.level).toBe(1);
    expect(progress.completedLessonIds).toEqual([]);
    expect(progress.streak.current).toBe(0);
  });
});

describe("todayIsoDay", () => {
  it("formats an explicit time zone for deterministic calculations", () => {
    expect(todayIsoDay(new Date("2026-12-05T13:45:00Z"), "UTC")).toBe(
      "2026-12-05",
    );
    expect(todayIsoDay(new Date("2026-12-31T23:59:59Z"), "UTC")).toBe(
      "2026-12-31",
    );
  });

  it("uses the supplied local zone instead of UTC near midnight", () => {
    const justBeforeLocalMidnight = new Date("2026-12-05T21:30:00Z");
    expect(todayIsoDay(justBeforeLocalMidnight, "UTC")).toBe("2026-12-05");
    expect(
      todayIsoDay(justBeforeLocalMidnight, "Indian/Antananarivo"),
    ).toBe("2026-12-06");
  });
});

describe("computeLessonCompletion", () => {
  const day = "2026-12-05";
  const target = lesson("lesson-greetings-1");

  it("awards XP, level, streak, mastery and reviews for a perfect lesson", () => {
    const session = perfectSession(atlasCurriculum, target);
    const { progress, completion } = computeLessonCompletion({
      progress: initialProgress(),
      curriculum: atlasCurriculum,
      lesson: target,
      session,
      day,
    });

    // Three correct answers at difficulty 1: 30 XP plus the perfect bonus.
    expect(completion.xpGained).toBe(45);
    expect(progress.xp).toBe(45);
    expect(progress.level).toBe(1);
    expect(completion.correct).toBe(3);
    expect(completion.total).toBe(3);

    expect(progress.streak.current).toBe(1);
    expect(progress.streak.lastCompletedDate).toBe(day);

    expect(progress.completedLessonIds).toEqual(["lesson-greetings-1"]);
    expect(progress.mastery["sign-hello"]).toBeCloseTo(0.75);
    expect(progress.mastery["sign-thank-you"]).toBeCloseTo(0.75);
    expect(progress.mastery["sign-goodbye"]).toBeUndefined();

    const queued = progress.reviewQueue.map((item) => item.signId);
    expect(queued).toContain("sign-hello");
    expect(queued).toContain("sign-thank-you");
    expect(queued).toContain("sign-goodbye");
    expect(completion.lessonId).toBe("lesson-greetings-1");
    expect(completion.streakDays).toBe(1);
    expect(completion.level).toBe(progress.level);
  });

  it("scales XP with accuracy and never goes negative", () => {
    let session = createLessonSession(target.id);
    session = answerExercise(session, target.exerciseIds[0]!, "choice-a", true);
    session = answerExercise(session, target.exerciseIds[1]!, "choice-b", false);

    const { progress, completion } = computeLessonCompletion({
      progress: initialProgress(),
      curriculum: atlasCurriculum,
      lesson: target,
      session,
      day,
    });

    // One of two correct at difficulty 1: round(10 * 1 * 0.5) = 5 XP.
    expect(completion.xpGained).toBe(5);
    expect(progress.xp).toBe(5);
    expect(progress.mastery["sign-hello"]).toBeCloseTo(0.75);
  });

  it("grants partial mastery for a wrong first attempt", () => {
    let session = createLessonSession(target.id);
    session = answerExercise(session, target.exerciseIds[0]!, "choice-a", false);
    session = answerExercise(session, target.exerciseIds[1]!, "choice-b", false);

    const { progress, completion } = computeLessonCompletion({
      progress: initialProgress(),
      curriculum: atlasCurriculum,
      lesson: target,
      session,
      day,
    });

    expect(completion.xpGained).toBe(0);
    expect(progress.xp).toBe(0);
    expect(progress.mastery["sign-hello"]).toBeCloseTo(0.25);
  });

  it("keeps the streak on a second lesson the same day", () => {
    const first = computeLessonCompletion({
      progress: initialProgress(),
      curriculum: atlasCurriculum,
      lesson: target,
      session: perfectSession(atlasCurriculum, target),
      day,
    });
    const second = computeLessonCompletion({
      progress: first.progress,
      curriculum: atlasCurriculum,
      lesson: lesson("lesson-greetings-2"),
      session: perfectSession(atlasCurriculum, lesson("lesson-greetings-2")),
      day,
    });

    expect(second.progress.streak.current).toBe(1);
    expect(second.progress.streak.longest).toBe(1);
    expect(second.progress.completedLessonIds).toEqual([
      "lesson-greetings-1",
      "lesson-greetings-2",
    ]);
    expect(second.progress.xp).toBe(first.progress.xp + second.completion.xpGained);
  });

  it("does not queue a sign twice across replays", () => {
    const once = computeLessonCompletion({
      progress: initialProgress(),
      curriculum: atlasCurriculum,
      lesson: target,
      session: perfectSession(atlasCurriculum, target),
      day,
    });
    const twice = computeLessonCompletion({
      progress: once.progress,
      curriculum: atlasCurriculum,
      lesson: target,
      session: perfectSession(atlasCurriculum, target),
      day: "2026-12-06",
    });

    const ids = twice.progress.reviewQueue.map((item) => item.signId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(target.signIds.length);
  });

  it("advances the streak on consecutive days", () => {
    const first = computeLessonCompletion({
      progress: initialProgress(),
      curriculum: atlasCurriculum,
      lesson: target,
      session: perfectSession(atlasCurriculum, target),
      day: "2026-12-05",
    });
    const second = computeLessonCompletion({
      progress: first.progress,
      curriculum: atlasCurriculum,
      lesson: target,
      session: perfectSession(atlasCurriculum, target),
      day: "2026-12-06",
    });
    expect(second.progress.streak.current).toBe(2);
    expect(second.progress.streak.longest).toBe(2);
  });

  it("does not mutate the input progress", () => {
    const before: UserAtlasProgress = initialProgress();
    const snapshot = JSON.stringify(before);
    computeLessonCompletion({
      progress: before,
      curriculum: atlasCurriculum,
      lesson: target,
      session: perfectSession(atlasCurriculum, target),
      day,
    });
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe("sanitizeStoredSnapshot", () => {
  it("accepts a payload written by the store", () => {
    const payload = {
      progress: initialProgress(),
      session: createLessonSession("lesson-greetings-1"),
      lastCompletion: null,
    };
    const result = sanitizeStoredSnapshot(payload);
    expect(result).not.toBeNull();
    expect(result?.progress.xp).toBe(0);
    expect(result?.session?.lessonId).toBe("lesson-greetings-1");
  });

  it("rejects non objects and missing fields", () => {
    expect(sanitizeStoredSnapshot(null)).toBeNull();
    expect(sanitizeStoredSnapshot("nope")).toBeNull();
    expect(sanitizeStoredSnapshot({})).toBeNull();
    expect(sanitizeStoredSnapshot({ progress: { xp: -1 } })).toBeNull();
    expect(sanitizeStoredSnapshot({ progress: { ...initialProgress(), level: 0 } })).toBeNull();
    expect(
      sanitizeStoredSnapshot({
        progress: {
          ...initialProgress(),
          reviewQueue: [{ signId: "broken" }],
        },
      }),
    ).toBeNull();
  });

  describe("startLesson", () => {
    it("resumes an unfinished session for the same lesson", () => {
      useAtlasProgress.getState().reset();
      useAtlasProgress.getState().startLesson("lesson-greetings-1");
      useAtlasProgress.setState({
        session: {
          ...createLessonSession("lesson-greetings-1"),
          studyIndex: 1,
        },
      });

      useAtlasProgress.getState().startLesson("lesson-greetings-1");

      expect(useAtlasProgress.getState().session?.studyIndex).toBe(1);
    });

    it("starts over when the same lesson is replayed after its summary", () => {
      useAtlasProgress.setState({
        session: {
          ...createLessonSession("lesson-greetings-1"),
          phase: "summary",
          exerciseIndex: 2,
        },
        lastCompletion: {
          lessonId: "lesson-greetings-1",
          xpGained: 25,
          correct: 2,
          total: 2,
          level: 1,
          streakDays: 1,
        },
      });

      useAtlasProgress.getState().startLesson("lesson-greetings-1");

      expect(useAtlasProgress.getState().session).toEqual(
        createLessonSession("lesson-greetings-1"),
      );
      expect(useAtlasProgress.getState().lastCompletion).toBeNull();
      useAtlasProgress.getState().reset();
    });
  });

  it("keeps a valid progress while dropping a broken session", () => {
    const result = sanitizeStoredSnapshot({
      progress: initialProgress(),
      session: { lessonId: 42 },
      lastCompletion: "broken",
    });
    expect(result).not.toBeNull();
    expect(result?.session).toBeNull();
    expect(result?.lastCompletion).toBeNull();
  });

  it("exposes a stable storage key", () => {
    expect(ATLAS_PROGRESS_STORAGE_KEY).toBe("atlas:progress");
  });
});
