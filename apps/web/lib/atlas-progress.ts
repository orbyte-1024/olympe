"use client";

import { useSyncExternalStore } from "react";
import type {
  AtlasCurriculum,
  AtlasLesson,
  UserAtlasProgress,
} from "@olympe/contracts";
import { userAtlasProgressSchema } from "@olympe/contracts";
import {
  createLessonSession,
  advanceExercise as advanceSessionExercise,
  advanceStudy as advanceSessionStudy,
  answerExercise as recordSessionAnswer,
  createAtlasProgressQueue,
  createAtlasProgressSyncClient,
  computeLessonCompletion,
  initialProgress,
  mergeAtlasProgress,
  revealSign as revealSessionSign,
  todayIsoDay,
  type LessonCompletion,
  type LessonSession,
  type NewAtlasProgressSyncEvent,
} from "@olympe/atlas";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export { computeLessonCompletion, initialProgress, todayIsoDay };
export type { LessonCompletion };

/** Local storage key holding the learner progress. Local first: no API yet. */
export const ATLAS_PROGRESS_STORAGE_KEY = "atlas:progress";

export type AtlasProgressSnapshot = {
  progress: UserAtlasProgress;
  session: LessonSession | null;
  lastCompletion: LessonCompletion | null;
};

export type AtlasProgressSyncStatus = {
  pendingCount: number;
  rejectedCount: number;
  storageError: boolean;
};

const INITIAL_SYNC_STATUS: AtlasProgressSyncStatus = {
  pendingCount: 0,
  rejectedCount: 0,
  storageError: false,
};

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
  retryHydration(): void;
  setHydrationError(error: boolean): void;
  /** Clears everything: used by tests. */
  reset(): void;
};

export type AtlasProgressStore = AtlasProgressSnapshot &
  AtlasProgressActions & {
    hydrationError: boolean;
    syncStatus: AtlasProgressSyncStatus;
  };

/**
 * Local-first progress store.
 *
 * Persistence is skipped during hydration: the server and the first client
 * render both show the defaults, then `AtlasProgressHydrator` rehydrates from
 * local storage after mount, which avoids hydration mismatches in Next.js.
 */
export const useAtlasProgress = create<AtlasProgressStore>()(
  persist(
    (set, get) => ({
      progress: initialProgress(),
      session: null,
      lastCompletion: null,
      hydrationError: false,
      syncStatus: INITIAL_SYNC_STATUS,

      retryHydration() {
        set({ hydrationError: false });
        void useAtlasProgress.persist.rehydrate();
      },

      setHydrationError(hydrationError) {
        set({ hydrationError });
      },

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
        const session = get().session;
        if (session === null) return;
        const alreadyAnswered = session.answers.some(
          (answer) => answer.exerciseId === exerciseId,
        );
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
        if (!alreadyAnswered) {
          enqueueAtlasProgressEvent({
            type: "exercise_answered",
            lessonId: session.lessonId,
            exerciseId,
            answerId: choiceId,
            correct,
          });
        }
      },

      advanceStudy(lesson) {
        set((state) =>
          state.session === null
            ? state
            : { session: advanceSessionStudy(state.session, lesson.signIds.length) },
        );
      },

      advanceExercise(curriculum, lesson) {
        const state = get();
        if (state.session === null) return;
        const session = advanceSessionExercise(
          state.session,
          lesson.exerciseIds.length,
        );
        if (session.phase !== "summary" || state.session.phase === "summary") {
          set({ session });
          return;
        }
        const { progress, completion } = computeLessonCompletion({
          progress: state.progress,
          curriculum,
          lesson,
          session,
        });
        set({ session, progress, lastCompletion: completion });
        enqueueAtlasProgressEvent({
          type: "lesson_completed",
          lessonId: lesson.id,
          completedAt: todayIsoDay(),
        });
        enqueueAtlasProgressEvent({
          type: "xp_earned",
          lessonId: lesson.id,
          amount: completion.xpGained,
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
          hydrationError: false,
          syncStatus: INITIAL_SYNC_STATUS,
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
      onRehydrateStorage: () => (state, error) => {
        useAtlasProgress.getState().setHydrationError(error !== undefined);
      },
    },
  ),
);

function subscribeToAtlasHydration(onStoreChange: () => void): () => void {
  return useAtlasProgress.persist.onFinishHydration(() => onStoreChange());
}

function getAtlasHydrationSnapshot(): boolean {
  return useAtlasProgress.persist.hasHydrated();
}

/** Keeps the path neutral until the persisted progress has been read. */
export function useAtlasProgressHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToAtlasHydration,
    getAtlasHydrationSnapshot,
    () => false,
  );
}

export const atlasProgressSyncQueue = createAtlasProgressQueue({
  storage: {
    async getItem(key) {
      return localStorage.getItem(key);
    },
    async setItem(key, value) {
      localStorage.setItem(key, value);
    },
  },
  createEventId: () => crypto.randomUUID(),
});

export async function refreshAtlasProgressSyncStatus(): Promise<void> {
  try {
    const entries = await atlasProgressSyncQueue.all();
    useAtlasProgress.setState({
      syncStatus: {
        pendingCount: entries.filter((entry) => entry.status === "pending")
          .length,
        rejectedCount: entries.filter((entry) => entry.status === "rejected")
          .length,
        storageError: false,
      },
    });
  } catch {
    useAtlasProgress.setState((state) => ({
      syncStatus: {
        ...state.syncStatus,
        pendingCount: Math.max(1, state.syncStatus.pendingCount),
        storageError: true,
      },
    }));
  }
}

const atlasProgressConnectivity = {
  isOnline: () =>
    typeof navigator !== "undefined" && navigator.onLine,
  subscribe(listener: (online: boolean) => void) {
    if (typeof window === "undefined") return () => {};
    const onOnline = () => listener(true);
    const onOffline = () => listener(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  },
};

export const atlasProgressSyncClient = createAtlasProgressSyncClient({
  baseUrl: "",
  fetch: (input, init) =>
    fetch(input, { ...init, credentials: "include" }),
  queue: atlasProgressSyncQueue,
  connectivity: atlasProgressConnectivity,
  async applyProgress(remoteProgress) {
    useAtlasProgress.setState((state) => ({
      progress: mergeAtlasProgress(state.progress, remoteProgress),
    }));
    await refreshAtlasProgressSyncStatus();
  },
});

let syncSessionActive = false;
let stopProgressSync: (() => void) | undefined;

export function setAtlasProgressSyncActive(active: boolean): void {
  if (syncSessionActive === active) return;
  syncSessionActive = active;
  if (!active) {
    stopProgressSync?.();
    stopProgressSync = undefined;
    return;
  }
  stopProgressSync = atlasProgressSyncClient.start(() => {
    void refreshAtlasProgressSyncStatus();
  });
  void refreshAtlasProgressSyncStatus();
}

function enqueueAtlasProgressEvent(
  event: NewAtlasProgressSyncEvent,
): void {
  const enqueue = syncSessionActive
    ? atlasProgressSyncClient.enqueue(event)
    : atlasProgressSyncQueue.enqueue(event);
  void enqueue.then(
    () => refreshAtlasProgressSyncStatus(),
    () => {
      useAtlasProgress.setState((state) => ({
        syncStatus: {
          ...state.syncStatus,
          pendingCount: Math.max(1, state.syncStatus.pendingCount),
          storageError: true,
        },
      }));
    },
  );
}
