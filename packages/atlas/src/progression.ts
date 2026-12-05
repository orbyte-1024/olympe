import type {
  SignItem,
  AtlasCurriculum,
  AtlasLesson,
  UserAtlasProgress,
} from "@olympe/contracts";

/**
 * Returns only the signs that may reach production.
 *
 * A sign ships when a fluent signer validated it and its status says so.
 * Draft entries stay available for development and tests but are filtered
 * out everywhere a learner could see them.
 */
export function selectProductionSigns(signs: readonly SignItem[]): SignItem[] {
  return signs.filter(
    (sign) => sign.validatedBySigner && sign.status === "validated",
  );
}

/** Signs a learner sees for a lesson, draft entries excluded. */
export function selectLessonSigns(
  curriculum: AtlasCurriculum,
  lesson: AtlasLesson,
): SignItem[] {
  const byId = new Map(curriculum.signs.map((sign) => [sign.id, sign]));
  const signs: SignItem[] = [];
  for (const signId of lesson.signIds) {
    const sign = byId.get(signId);
    if (sign !== undefined) {
      signs.push(sign);
    }
  }
  return selectProductionSigns(signs);
}

/** Average mastery of the given sign ids, 0 when none is known yet. */
export function masteryOf(
  progress: UserAtlasProgress,
  signIds: readonly string[],
): number {
  if (signIds.length === 0) {
    return 0;
  }

  let total = 0;
  for (const signId of signIds) {
    total += progress.mastery[signId] ?? 0;
  }
  return total / signIds.length;
}

/**
 * Whether a lesson is unlocked for the learner.
 *
 * "start" lessons are always open. Any other rule requires the referenced
 * prerequisite lesson to be completed, plus a minimal mastery on that
 * prerequisite's signs when the rule asks for it.
 */
export function isLessonUnlocked(
  curriculum: AtlasCurriculum,
  progress: UserAtlasProgress,
  lesson: AtlasLesson,
): boolean {
  const rule = lesson.unlockRule;
  if (rule.type === "start") {
    return true;
  }

  if (!progress.completedLessonIds.includes(rule.lessonId)) {
    return false;
  }

  if (rule.type === "lesson-completed") {
    return true;
  }

  const prerequisite = curriculum.lessons.find(
    (item) => item.id === rule.lessonId,
  );
  if (prerequisite === undefined) {
    return false;
  }

  return masteryOf(progress, prerequisite.signIds) >= rule.minMastery;
}

export type LessonState = "locked" | "available" | "in-progress" | "completed";

/**
 * Display state of a lesson in the learning path.
 *
 * A lesson is "completed" once finished, "in-progress" as soon as one of its
 * signs has any mastery, "available" when unlocked but untouched, else
 * "locked".
 */
export function lessonState(
  curriculum: AtlasCurriculum,
  progress: UserAtlasProgress,
  lesson: AtlasLesson,
): LessonState {
  if (progress.completedLessonIds.includes(lesson.id)) {
    return "completed";
  }
  if (!isLessonUnlocked(curriculum, progress, lesson)) {
    return "locked";
  }
  if (masteryOf(progress, lesson.signIds) > 0) {
    return "in-progress";
  }
  return "available";
}
