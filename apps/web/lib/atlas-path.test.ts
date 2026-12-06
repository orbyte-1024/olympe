import { describe, expect, it } from "vitest";
import type { AtlasLesson, UserAtlasProgress } from "@olympe/contracts";
import {
  atlasCurriculum,
  createLessonSession,
  initialProgress,
} from "@olympe/atlas";
import {
  isSolidSegment,
  summarizeAtlasPath,
  type AtlasPathSummary,
  type LessonPathStep,
} from "./atlas-path";

function lessonById(lessonId: string): AtlasLesson {
  const found = atlasCurriculum.lessons.find((lesson) => lesson.id === lessonId);
  if (found === undefined) throw new Error(`Unknown lesson "${lessonId}".`);
  return found;
}

function progressWith(
  completedLessonIds: string[],
  overrides: Partial<UserAtlasProgress> = {},
): UserAtlasProgress {
  return { ...initialProgress(), completedLessonIds, ...overrides };
}

/** Progress that finishes every lesson of the real curriculum in path order. */
function completedAll(): UserAtlasProgress {
  const ordered = [...atlasCurriculum.tracks]
    .sort((a, b) => a.order - b.order)
    .flatMap((track) =>
      track.lessonIds.filter((id) =>
        atlasCurriculum.lessons.some((lesson) => lesson.id === id),
      ),
    );
  return progressWith(ordered);
}

function flatSteps(summary: AtlasPathSummary): LessonPathStep[] {
  return summary.modules.flatMap((module) => module.steps);
}

function nextLessonOf(lesson: AtlasLesson): AtlasLesson {
  const next = atlasCurriculum.lessons.find(
    (candidate) =>
      candidate.trackId === lesson.trackId && candidate.order === lesson.order + 1,
  );
  if (next === undefined) throw new Error(`No lesson after "${lesson.id}".`);
  return next;
}

const base = { curriculum: atlasCurriculum };
const firstLesson = atlasCurriculum.lessons[0]!;

describe("summarizeAtlasPath", () => {
  it("starts a new learner on the first unlocked lesson", () => {
    const summary = summarizeAtlasPath({
      ...base,
      progress: initialProgress(),
      session: null,
    });

    expect(summary.level).toBe(1);
    expect(summary.xp).toBe(0);
    expect(summary.streakDays).toBe(0);
    expect(summary.completedCount).toBe(0);
    expect(summary.totalCount).toBe(atlasCurriculum.lessons.length);
    expect(summary.percent).toBe(0);

    const steps = flatSteps(summary);
    expect(steps).toHaveLength(summary.totalCount);

    const current = steps.filter((step) => step.status === "current");
    expect(current).toHaveLength(1);
    expect(current[0]?.lesson.id).toBe(firstLesson.id);
    expect(current[0]?.action).toBe("start");

    // The seed curriculum has more than one "start" lesson (the Malagasy
    // dictionary): those stay available, every gated lesson stays locked.
    for (const step of steps) {
      if (step.lesson.id === firstLesson.id) continue;
      expect(step.status).toBe(
        step.lesson.unlockRule.type === "start" ? "available" : "locked",
      );
    }

    expect(summary.modules[0]?.locked).toBe(false);
  });

  it("reads level, XP and streak from the stored progress", () => {
    const progress = progressWith([firstLesson.id], {
      xp: 4_321,
      level: 9,
      streak: { current: 6, longest: 6, lastCompletedDate: "2026-12-06" },
    });
    const summary = summarizeAtlasPath({ ...base, progress, session: null });

    expect(summary.level).toBe(9);
    expect(summary.xp).toBe(4_321);
    expect(summary.streakDays).toBe(6);
  });

  it("marks one finished lesson as completed and unlocks the next", () => {
    const summary = summarizeAtlasPath({
      ...base,
      progress: progressWith([firstLesson.id]),
      session: null,
    });
    const steps = flatSteps(summary);

    expect(steps[0]?.status).toBe("completed");
    expect(steps[0]?.action).toBeUndefined();
    expect(nextLessonOf(firstLesson).id).toBe(steps[1]?.lesson.id);
    expect(steps[1]?.status).toBe("current");
    expect(steps[1]?.action).toBe("start");
    expect(summary.completedCount).toBe(1);
    expect(summary.percent).toBeCloseTo(
      (1 / summary.totalCount) * 100,
    );
  });

  it("marks the lesson of an active session as in-progress with a continue action", () => {
    const secondLesson = nextLessonOf(firstLesson);
    const summary = summarizeAtlasPath({
      ...base,
      progress: progressWith([firstLesson.id]),
      session: createLessonSession(secondLesson.id),
    });
    const steps = flatSteps(summary);

    expect(steps[1]?.status).toBe("in-progress");
    expect(steps[1]?.action).toBe("continue");
    // The highlighted step never duplicates onto another lesson.
    expect(steps.filter((step) => step.action !== undefined)).toHaveLength(1);
  });

  it("ignores a session resting on the summary screen", () => {
    const summary = summarizeAtlasPath({
      ...base,
      progress: initialProgress(),
      session: { ...createLessonSession(firstLesson.id), phase: "summary" },
    });
    const steps = flatSteps(summary);

    expect(steps[0]?.status).toBe("current");
    expect(steps[0]?.action).toBe("start");
  });

  it("reports every lesson completed when the whole path is finished", () => {
    const summary = summarizeAtlasPath({
      ...base,
      progress: completedAll(),
      session: null,
    });
    const steps = flatSteps(summary);

    expect(summary.completedCount).toBe(summary.totalCount);
    expect(summary.percent).toBe(100);
    expect(steps.every((step) => step.status === "completed")).toBe(true);
    expect(steps.some((step) => step.action !== undefined)).toBe(false);
    expect(
      summary.modules.every(
        (module) =>
          !module.locked && module.completedCount === module.totalCount,
      ),
    ).toBe(true);
  });

  it("ignores completed ids that no longer exist in the curriculum", () => {
    const mixed = summarizeAtlasPath({
      ...base,
      progress: progressWith([firstLesson.id, "lesson-removed-from-curriculum"]),
      session: null,
    });
    expect(mixed.completedCount).toBe(1);
    expect(mixed.totalCount).toBe(atlasCurriculum.lessons.length);
    expect(mixed.percent).toBeCloseTo((1 / mixed.totalCount) * 100);
    expect(flatSteps(mixed)[0]?.status).toBe("completed");

    const obsoleteOnly = summarizeAtlasPath({
      ...base,
      progress: progressWith(["lesson-removed-from-curriculum"]),
      session: null,
    });
    expect(obsoleteOnly.completedCount).toBe(0);
    expect(obsoleteOnly.totalCount).toBe(atlasCurriculum.lessons.length);
    expect(obsoleteOnly.percent).toBe(0);
    expect(
      flatSteps(obsoleteOnly).some(
        (step) => step.lesson.id === "lesson-removed-from-curriculum",
      ),
    ).toBe(false);
  });

  it("locks a module while its first lesson is locked", () => {
    const summary = summarizeAtlasPath({
      ...base,
      progress: initialProgress(),
      session: null,
    });
    const lockedModules = summary.modules.filter((module) => module.locked);

    expect(lockedModules.length).toBeGreaterThan(0);
    for (const pathModule of summary.modules) {
      expect(pathModule.totalCount).toBe(pathModule.steps.length);
      expect(pathModule.completedCount).toBe(0);
      expect(pathModule.locked).toBe(
        pathModule.steps[0]?.status === "locked",
      );
    }
    expect(
      lockedModules.every((module) =>
        module.steps.every((step) => step.status === "locked"),
      ),
    ).toBe(true);

    // The first lesson of a locked module opens the module once completed.
    const target = lockedModules[0]!;
    const targetFirstLesson = lessonById(target.track.lessonIds[0]!);
    const unlocked = summarizeAtlasPath({
      ...base,
      progress: progressWith([targetFirstLesson.id]),
      session: null,
    }).modules.find((module) => module.track.id === target.track.id);

    expect(unlocked?.locked).toBe(false);
    expect(unlocked?.completedCount).toBe(1);
  });

  it("counts modules, lessons and percentages from the real curriculum data", () => {
    const completed = atlasCurriculum.lessons
      .slice(0, 3)
      .map((lesson) => lesson.id);
    const summary = summarizeAtlasPath({
      ...base,
      progress: progressWith(completed),
      session: null,
    });

    expect(summary.totalCount).toBe(atlasCurriculum.lessons.length);
    expect(summary.totalCount).toBeGreaterThan(0);
    expect(summary.completedCount).toBe(completed.length);
    expect(summary.percent).toBeCloseTo(
      (completed.length / atlasCurriculum.lessons.length) * 100,
    );
    expect(summary.modules).toHaveLength(atlasCurriculum.tracks.length);
    expect(summary.modules.map((module) => module.number)).toEqual(
      atlasCurriculum.tracks.map((_, index) => index + 1),
    );
    for (const pathModule of summary.modules) {
      const expectedLessons = atlasCurriculum.lessons.filter(
        (lesson) => lesson.trackId === pathModule.track.id,
      ).length;
      expect(pathModule.totalCount).toBe(expectedLessons);
      expect(pathModule.completedCount).toBe(
        completed.filter((lessonId) =>
          pathModule.steps.some((step) => step.lesson.id === lessonId),
        ).length,
      );
    }
    const summed = summary.modules.reduce(
      (total, module) => total + module.totalCount,
      0,
    );
    expect(summed).toBe(summary.totalCount);
  });
});

describe("isSolidSegment", () => {
  function step(status: LessonPathStep["status"]): LessonPathStep {
    return { lesson: firstLesson, status };
  }

  it("is solid only behind a completed step and when the next one is open", () => {
    expect(isSolidSegment(step("completed"), step("current"))).toBe(true);
    expect(isSolidSegment(step("completed"), step("available"))).toBe(true);
    expect(isSolidSegment(step("completed"), step("locked"))).toBe(false);
    expect(isSolidSegment(step("current"), step("locked"))).toBe(false);
    expect(isSolidSegment(step("locked"), step("locked"))).toBe(false);
  });
});
