import type {
  AtlasCurriculum,
  AtlasLesson,
  SignDifficulty,
  SignItem,
  UserAtlasProgress,
} from "@olympe/contracts";
import { calculateXp, levelForXp } from "./xp";
import { createReviewItem } from "./spaced-repetition";
import { emptyStreak, updateStreak } from "./streak";
import { sessionScore } from "./lesson-session";
import type { LessonSession } from "./lesson-session";

/** Summary shown once a lesson is finished. */
export type LessonCompletion = {
  lessonId: string;
  xpGained: number;
  correct: number;
  total: number;
  level: number;
  streakDays: number;
};

/** Progress stored before the first lesson is played. */
export function initialProgress(): UserAtlasProgress {
  return {
    xp: 0,
    level: 1,
    streak: emptyStreak(),
    completedLessonIds: [],
    mastery: {},
    reviewQueue: [],
  };
}

/** ISO calendar day in the device time zone, or an explicit zone for tests. */
export function todayIsoDay(date: Date = new Date(), timeZone?: string): string {
  const options = {
    ...(timeZone === undefined ? {} : { timeZone }),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  } as const;
  const parts = new Intl.DateTimeFormat("en-CA", options).formatToParts(date);
  const part = (type: "year" | "month" | "day") => {
    const value = parts.find((item) => item.type === type)?.value;
    if (value === undefined) {
      throw new Error(`Missing ${type} from formatted calendar date.`);
    }
    return value;
  };
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function clampMastery(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Applies a finished lesson session to the learner progress.
 *
 * Pure: takes the current progress and returns the updated progress plus the
 * completion summary. XP scales with accuracy and the hardest sign of the
 * lesson, the streak advances by one day, mastery grows per first attempt and
 * every lesson sign joins the review queue once.
 */
export function computeLessonCompletion(input: {
  progress: UserAtlasProgress;
  curriculum: AtlasCurriculum;
  lesson: AtlasLesson;
  session: LessonSession;
  day?: string;
}): { progress: UserAtlasProgress; completion: LessonCompletion } {
  const { curriculum, lesson, session } = input;
  const day = input.day ?? todayIsoDay();
  const { correct, total } = sessionScore(session);

  const lessonSigns = lesson.signIds
    .map((signId) => curriculum.signs.find((sign) => sign.id === signId))
    .filter((sign): sign is SignItem => sign !== undefined);
  const difficulty = lessonSigns.reduce<SignDifficulty>(
    (max, sign) => (sign.difficulty > max ? sign.difficulty : max),
    1,
  );

  const xpGained = calculateXp({
    correctAnswers: correct,
    totalAnswers: total,
    difficulty,
  });
  const xp = input.progress.xp + xpGained;

  const exerciseById = new Map(
    curriculum.exercises.map((exercise) => [exercise.id, exercise]),
  );
  const mastery = { ...input.progress.mastery };
  for (const answer of session.answers) {
    const exercise = exerciseById.get(answer.exerciseId);
    if (exercise === undefined || exercise.type === "match-pairs") continue;
    const gain = answer.correct ? 0.75 : 0.25;
    mastery[exercise.signId] = clampMastery(
      (mastery[exercise.signId] ?? 0) + gain,
    );
  }

  const reviewQueue = [...input.progress.reviewQueue];
  for (const signId of lesson.signIds) {
    if (!reviewQueue.some((item) => item.signId === signId)) {
      reviewQueue.push(createReviewItem(signId, day));
    }
  }

  const completedLessonIds = input.progress.completedLessonIds.includes(lesson.id)
    ? input.progress.completedLessonIds
    : [...input.progress.completedLessonIds, lesson.id];

  const streak = updateStreak(input.progress.streak, day);
  const progress: UserAtlasProgress = {
    xp,
    level: levelForXp(xp),
    streak,
    completedLessonIds,
    mastery,
    reviewQueue,
  };

  return {
    progress,
    completion: {
      lessonId: lesson.id,
      xpGained,
      correct,
      total,
      level: progress.level,
      streakDays: streak.current,
    },
  };
}
