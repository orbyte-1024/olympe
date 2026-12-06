import type {
  AtlasCurriculum,
  AtlasLesson,
  AtlasTrack,
  UserAtlasProgress,
} from "@olympe/contracts";
import { isLessonUnlocked, type LessonSession } from "@olympe/atlas";

/**
 * Pure view model of the learning path.
 *
 * Every number the `/atlas` screen shows (level, XP, streak, lesson states,
 * completed count, module counters) is derived here from the curriculum and
 * the stored progress, so the display can never drift from the progress store.
 * No React, no store access and no duplicated formula: unlocking always goes
 * through `isLessonUnlocked` from `@olympe/atlas`, and level, XP and streak
 * are read as stored instead of being recomputed.
 *
 * Exported functions:
 * - `summarizeAtlasPath({ curriculum, progress, session? })`
 *   -> `AtlasPathSummary`: global counters, level, XP, streak, and one entry
 *   per module with its ordered lesson steps.
 * - `isSolidSegment(behind, ahead)`
 *   -> `boolean`: whether the path connector between two steps is solid.
 *
 * Completed ids that no longer exist in the curriculum are ignored by every
 * counter, so a curriculum update never inflates or breaks the path.
 */

/** Display state of one lesson on the path. */
export type LessonPathStatus =
  | "completed"
  | "in-progress"
  | "current"
  | "available"
  | "locked";

/** Call to action carried by the highlighted step, if any. */
export type LessonPathAction = "start" | "continue";

export type LessonPathStep = {
  lesson: AtlasLesson;
  status: LessonPathStatus;
  /** Petals and bubble: the single step the learner should act on now. */
  action?: LessonPathAction;
};

export type ModulePathSummary = {
  track: AtlasTrack;
  /** 1-based position of the module in the path. */
  number: number;
  steps: LessonPathStep[];
  completedCount: number;
  totalCount: number;
  /** A module stays locked while its first lesson is locked. */
  locked: boolean;
};

export type AtlasPathSummary = {
  modules: ModulePathSummary[];
  /** Stored level, never recomputed here. */
  level: number;
  xp: number;
  /** Current streak in days, from `progress.streak.current`. */
  streakDays: number;
  /** Completed lessons that still exist in the curriculum. */
  completedCount: number;
  /** Every lesson of the curriculum. */
  totalCount: number;
  /** `completedCount / totalCount` as a percentage, 0 on an empty path. */
  percent: number;
};

export type AtlasPathInput = {
  curriculum: AtlasCurriculum;
  progress: UserAtlasProgress;
  session?: LessonSession | null;
};

/** Lessons of a track, in path order, skipping ids the curriculum no longer has. */
function trackLessons(
  curriculum: AtlasCurriculum,
  track: AtlasTrack,
): AtlasLesson[] {
  const byId = new Map(curriculum.lessons.map((lesson) => [lesson.id, lesson]));
  return track.lessonIds
    .map((id) => byId.get(id))
    .filter((lesson): lesson is AtlasLesson => lesson !== undefined);
}

/**
 * Derives the whole learning path view model.
 *
 * Status precedence per lesson: completed, then an active session
 * ("in-progress", a session sitting on the summary screen already counted the
 * lesson as completed), then locked, then "current" for the first unlocked
 * lesson that is not finished, else "available".
 *
 * Completed ids that no longer exist in the curriculum are ignored: a
 * curriculum update must never inflate or break the counters.
 */
export function summarizeAtlasPath(
  input: AtlasPathInput,
): AtlasPathSummary {
  const { curriculum, progress, session } = input;
  const completed = new Set(progress.completedLessonIds);
  const orderedTracks = [...curriculum.tracks].sort(
    (a, b) => a.order - b.order,
  );

  const flatLessons = orderedTracks.flatMap((track) =>
    trackLessons(curriculum, track),
  );

  const sessionLessonId =
    session !== undefined &&
    session !== null &&
    session.phase !== "summary" &&
    !completed.has(session.lessonId) &&
    flatLessons.some((lesson) => lesson.id === session.lessonId)
      ? session.lessonId
      : null;

  // First unlocked lesson that is not finished: the "current" step.
  const currentLessonId =
    flatLessons.find(
      (lesson) =>
        !completed.has(lesson.id) &&
        isLessonUnlocked(curriculum, progress, lesson),
    )?.id ?? null;

  // One highlighted step at a time: an open session wins over "current".
  const highlightedLessonId = sessionLessonId ?? currentLessonId;

  const modules: ModulePathSummary[] = orderedTracks.map((track, index) => {
    const lessons = trackLessons(curriculum, track);
    const steps: LessonPathStep[] = lessons.map((lesson) => {
      const isCompleted = completed.has(lesson.id);
      const isSession =
        sessionLessonId !== null && lesson.id === sessionLessonId;
      const unlocked = isLessonUnlocked(curriculum, progress, lesson);

      let status: LessonPathStatus;
      if (isCompleted) status = "completed";
      else if (isSession) status = "in-progress";
      else if (!unlocked) status = "locked";
      else if (lesson.id === currentLessonId) status = "current";
      else status = "available";

      // A single step ever carries the bubble: an open session wins, else the
      // current lesson gets "start".
      const action: LessonPathAction | undefined =
        highlightedLessonId === lesson.id
          ? sessionLessonId !== null
            ? "continue"
            : "start"
          : undefined;

      return action === undefined
        ? { lesson, status }
        : { lesson, status, action };
    });

    const completedCount = lessons.filter((lesson) =>
      completed.has(lesson.id),
    ).length;
    const firstStep = steps[0];

    return {
      track,
      number: index + 1,
      steps,
      completedCount,
      totalCount: lessons.length,
      locked: firstStep === undefined ? true : firstStep.status === "locked",
    };
  });

  const completedCount = flatLessons.filter((lesson) =>
    completed.has(lesson.id),
  ).length;
  const totalCount = flatLessons.length;

  return {
    modules,
    level: progress.level,
    xp: progress.xp,
    streakDays: progress.streak.current,
    completedCount,
    totalCount,
    percent: totalCount > 0 ? (completedCount / totalCount) * 100 : 0,
  };
}

/**
 * Whether the connector between two steps is a solid green line.
 *
 * Solid only when the step behind is finished and the step ahead is not
 * locked (a mastery gate can lock the next lesson after a completed one).
 */
export function isSolidSegment(
  behind: LessonPathStep,
  ahead: LessonPathStep,
): boolean {
  return behind.status === "completed" && ahead.status !== "locked";
}
