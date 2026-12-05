"use client";

import type {
  AtlasCurriculum,
  AtlasLesson,
  SignItem,
  SignDifficulty,
  UserAtlasProgress,
} from "@olympe/contracts";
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

/** ISO calendar day (UTC) used for streaks and review scheduling. */
export function todayIsoDay(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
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

  const progress = value.progress;
  if (!isRecord(progress)) return null;
  if (typeof progress.xp !== "number" || progress.xp < 0) return null;
  if (typeof progress.level !== "number" || progress.level < 1) return null;
  if (!Array.isArray(progress.completedLessonIds)) return null;
  if (!isRecord(progress.mastery)) return null;
  if (!Array.isArray(progress.reviewQueue)) return null;
  if (!isRecord(progress.streak)) return null;

  const streak = progress.streak;
  if (typeof streak.current !== "number" || typeof streak.longest !== "number") {
    return null;
  }

  const session =
    isRecord(value.session) && typeof value.session.lessonId === "string"
      ? (value.session as unknown as LessonSession)
      : null;
  const lastCompletion =
    isRecord(value.lastCompletion) &&
    typeof value.lastCompletion.lessonId === "string"
      ? (value.lastCompletion as unknown as LessonCompletion)
      : null;

  return {
    progress: progress as unknown as UserAtlasProgress,
    session,
    lastCompletion,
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
        set((state) => ({
          session:
            state.session?.lessonId === lessonId
              ? state.session
              : createLessonSession(lessonId),
          lastCompletion:
            state.session?.lessonId === lessonId ? state.lastCompletion : null,
        }));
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
