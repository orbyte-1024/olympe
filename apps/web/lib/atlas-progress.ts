"use client";

import type {
  AtlasCurriculum,
  AtlasLesson,
  SignItem,
  SignDifficulty,
  UserAtlasProgress,
} from "@olympe/contracts";
import { userAtlasProgressSchema } from "@olympe/contracts";
import {
  calculateXp,
  createLessonSession,
  createReviewItem,
  emptyStreak,
  levelForXp,
  sessionScore,
  updateStreak,
  advanceExercise as advanceSessionExercise,
  advanceStudy as advanceSessionStudy,
  answerExercise as recordSessionAnswer,
  revealSign as revealSessionSign,
  type LessonSession,
} from "@olympe/atlas";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Local storage key holding the learner progress. Local first: no API yet. */
export const ATLAS_PROGRESS_STORAGE_KEY = "atlas:progress";

/** Mastery granted for a correct first attempt on an exercise sign. */
const CORRECT_MASTERY_GAIN = 0.75;
/** Mastery granted for a wrong first attempt: progress, never punishment. */
const WRONG_MASTERY_GAIN = 0.25;

/** Summary shown once a lesson is finished. */
export type LessonCompletion = {
  lessonId: string;
  xpGained: number;
  correct: number;
  total: number;
  level: number;
  streakDays: number;
};

export type AtlasProgressSnapshot = {
  progress: UserAtlasProgress;
  session: LessonSession | null;
  lastCompletion: LessonCompletion | null;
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
    const gain = answer.correct ? CORRECT_MASTERY_GAIN : WRONG_MASTERY_GAIN;
    mastery[exercise.signId] = clampMastery((mastery[exercise.signId] ?? 0) + gain);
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isLessonSession(value: unknown): value is LessonSession {
  return (
    isRecord(value) &&
    typeof value.lessonId === "string" &&
    (value.phase === "study" ||
      value.phase === "exercises" ||
      value.phase === "summary") &&
    isNonNegativeInteger(value.studyIndex) &&
    isNonNegativeInteger(value.exerciseIndex) &&
    Array.isArray(value.answers) &&
    value.answers.every(
      (answer) =>
        isRecord(answer) &&
        typeof answer.exerciseId === "string" &&
        typeof answer.choiceId === "string" &&
        typeof answer.correct === "boolean",
    ) &&
    Array.isArray(value.revealedSignIds) &&
    value.revealedSignIds.every((signId) => typeof signId === "string")
  );
}

function isLessonCompletion(value: unknown): value is LessonCompletion {
  return (
    isRecord(value) &&
    typeof value.lessonId === "string" &&
    isNonNegativeInteger(value.xpGained) &&
    isNonNegativeInteger(value.correct) &&
    isNonNegativeInteger(value.total) &&
    value.correct <= value.total &&
    isNonNegativeInteger(value.level) &&
    value.level >= 1 &&
    isNonNegativeInteger(value.streakDays)
  );
}

/**
 * Validates a persisted payload before it reaches the store.
 *
 * Anything malformed (another app, an old version, corrupted storage) falls
 * back to null so the learner restarts from clean defaults instead of
 * crashing the lesson player.
 */
export function sanitizeStoredSnapshot(
  value: unknown,
): AtlasProgressSnapshot | null {
  if (!isRecord(value)) return null;

  const progress = userAtlasProgressSchema.safeParse(value.progress);
  if (!progress.success) return null;

  return {
    progress: progress.data,
    session: isLessonSession(value.session) ? value.session : null,
    lastCompletion: isLessonCompletion(value.lastCompletion)
      ? value.lastCompletion
      : null,
  };
}

type AtlasProgressActions = {
  /** Opens a lesson, resuming the stored session when it matches. */
  startLesson(lessonId: string): void;
  revealSign(signId: string): void;
  answerExercise(exerciseId: string, choiceId: string, correct: boolean): void;
  /** Moves to the next study sign, or opens the exercises. */
  advanceStudy(lesson: AtlasLesson): void;
  /**
   * Moves to the next exercise. Opening the summary also completes the
   * lesson: XP, streak, mastery and reviews are written exactly once, from
   * the click that finishes the last exercise.
   */
  advanceExercise(curriculum: AtlasCurriculum, lesson: AtlasLesson): void;
  /** Leaves the lesson player, keeping the saved progress. */
  leaveLesson(): void;
  /** Clears everything: used by tests. */
  reset(): void;
};

export type AtlasProgressStore = AtlasProgressSnapshot & AtlasProgressActions;

/**
 * Local-first progress store.
 *
 * Persistence is skipped during hydration: the server and the first client
 * render both show the defaults, then `AtlasProgressHydrator` rehydrates from
 * local storage after mount, which avoids hydration mismatches in Next.js.
 */
export const useAtlasProgress = create<AtlasProgressStore>()(
  persist(
    (set) => ({
      progress: initialProgress(),
      session: null,
      lastCompletion: null,

      startLesson(lessonId) {
        set((state) => {
          const canResume =
            state.session?.lessonId === lessonId &&
            state.session.phase !== "summary";
          return {
            session: canResume ? state.session : createLessonSession(lessonId),
            lastCompletion: canResume ? state.lastCompletion : null,
          };
        });
      },

      revealSign(signId) {
        set((state) =>
          state.session === null
            ? state
            : { session: revealSessionSign(state.session, signId) },
        );
      },

      answerExercise(exerciseId, choiceId, correct) {
        set((state) =>
          state.session === null
            ? state
            : {
                session: recordSessionAnswer(
                  state.session,
                  exerciseId,
                  choiceId,
                  correct,
                ),
              },
        );
      },

      advanceStudy(lesson) {
        set((state) =>
          state.session === null
            ? state
            : { session: advanceSessionStudy(state.session, lesson.signIds.length) },
        );
      },

      advanceExercise(curriculum, lesson) {
        set((state) => {
          if (state.session === null) return state;
          const session = advanceSessionExercise(
            state.session,
            lesson.exerciseIds.length,
          );
          if (session.phase !== "summary" || state.session.phase === "summary") {
            return { session };
          }
          const { progress, completion } = computeLessonCompletion({
            progress: state.progress,
            curriculum,
            lesson,
            session,
          });
          return { session, progress, lastCompletion: completion };
        });
      },

      leaveLesson() {
        set({ session: null, lastCompletion: null });
      },

      reset() {
        set({
          progress: initialProgress(),
          session: null,
          lastCompletion: null,
        });
      },
    }),
    {
      name: ATLAS_PROGRESS_STORAGE_KEY,
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): AtlasProgressSnapshot => ({
        progress: state.progress,
        session: state.session,
        lastCompletion: state.lastCompletion,
      }),
      merge: (persisted, current) => {
        const snapshot = sanitizeStoredSnapshot(persisted);
        if (snapshot === null) return current;
        return { ...current, ...snapshot };
      },
    },
  ),
);
