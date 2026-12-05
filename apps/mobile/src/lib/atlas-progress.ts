import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as Network from 'expo-network';
import {
  atlasCurriculum,
  advanceExercise,
  advanceStudy,
  answerExercise,
  computeLessonCompletion,
  createAtlasProgressQueue,
  createAtlasProgressSyncClient,
  createLessonSession,
  initialProgress,
  isLessonUnlocked,
  mergeAtlasProgress,
  revealSign,
  todayIsoDay,
  type LessonCompletion,
  type LessonSession,
  type NewAtlasProgressSyncEvent,
} from '@olympe/atlas';
import {
  userAtlasProgressSchema,
  type AtlasLesson,
  type UserAtlasProgress,
} from '@olympe/contracts';
import { useSyncExternalStore } from 'react';
import { API_BASE_URL, countingFetch } from './api';

export const ATLAS_PROGRESS_STORAGE_KEY = 'atlas:progress';

export type AtlasProgressSnapshot = {
  progress: UserAtlasProgress;
  session: LessonSession | null;
  lastCompletion: LessonCompletion | null;
};

type StoreSnapshot = AtlasProgressSnapshot & {
  ready: boolean;
  error: 'load' | 'invalid' | 'save' | null;
  syncPendingCount: number;
  syncRejectedCount: number;
  syncStorageError: boolean;
};

type AtlasProgressStore = StoreSnapshot & {
  startLesson(lessonId: string): void;
  revealSign(signId: string): void;
  answerExercise(exerciseId: string, choiceId: string, correct: boolean): void;
  advanceStudy(lesson: AtlasLesson): void;
  advanceExercise(lesson: AtlasLesson): void;
  leaveLesson(): void;
  retryStorage(): void;
};

const INITIAL: StoreSnapshot = {
  progress: initialProgress(),
  session: null,
  lastCompletion: null,
  ready: false,
  error: null,
  syncPendingCount: 0,
  syncRejectedCount: 0,
  syncStorageError: false,
};
const listeners = new Set<() => void>();
let snapshot = INITIAL;
let hydrationStarted = false;
let persistRevision = 0;
let persistChain: Promise<void> = Promise.resolve();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isLessonSession(value: unknown): value is LessonSession {
  return (
    isRecord(value) &&
    typeof value.lessonId === 'string' &&
    (value.phase === 'study' || value.phase === 'exercises' || value.phase === 'summary') &&
    Number.isInteger(value.studyIndex) &&
    Number(value.studyIndex) >= 0 &&
    Number.isInteger(value.exerciseIndex) &&
    Number(value.exerciseIndex) >= 0 &&
    Array.isArray(value.answers) &&
    value.answers.every(
      (answer) =>
        isRecord(answer) &&
        typeof answer.exerciseId === 'string' &&
        typeof answer.choiceId === 'string' &&
        typeof answer.correct === 'boolean',
    ) &&
    Array.isArray(value.revealedSignIds) &&
    value.revealedSignIds.every((signId) => typeof signId === 'string')
  );
}

function isLessonCompletion(value: unknown): value is LessonCompletion {
  return (
    isRecord(value) &&
    typeof value.lessonId === 'string' &&
    Number.isInteger(value.xpGained) &&
    Number(value.xpGained) >= 0 &&
    Number.isInteger(value.correct) &&
    Number(value.correct) >= 0 &&
    Number.isInteger(value.total) &&
    Number(value.total) >= Number(value.correct) &&
    Number.isInteger(value.level) &&
    Number(value.level) >= 1 &&
    Number.isInteger(value.streakDays) &&
    Number(value.streakDays) >= 0
  );
}

export function hydrateStoredValue(
  value: unknown,
): AtlasProgressSnapshot | null {
  if (!isRecord(value) || !isRecord(value.state)) return null;
  const state = value.state;
  const progress = userAtlasProgressSchema.safeParse(state.progress);
  if (!progress.success) return null;
  return {
    progress: progress.data,
    session: isLessonSession(state.session) ? state.session : null,
    lastCompletion: isLessonCompletion(state.lastCompletion)
      ? state.lastCompletion
      : null,
  };
}

function publish(next: StoreSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

async function persist(next: AtlasProgressSnapshot) {
  const revision = ++persistRevision;
  const storedState: AtlasProgressSnapshot = {
    progress: next.progress,
    session: next.session,
    lastCompletion: next.lastCompletion,
  };
  publish({ ...snapshot, ...storedState, error: null });
  const write = persistChain.then(() =>
    AsyncStorage.setItem(
      ATLAS_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        state: storedState,
        version: 1,
      }),
    ),
  );
  persistChain = write.then(
    () => undefined,
    () => undefined,
  );
  try {
    await write;
    if (revision === persistRevision) {
      publish({ ...snapshot, error: null });
    }
  } catch {
    if (revision === persistRevision) {
      publish({
        ...snapshot,
        ...storedState,
        error: 'save',
      });
    }
  }
}

function hydrate() {
  if (hydrationStarted) return;
  hydrationStarted = true;
  void AsyncStorage.getItem(ATLAS_PROGRESS_STORAGE_KEY)
    .then((stored) => {
      if (snapshot.ready) return;
      if (stored === null) {
        publish({ ...snapshot, ready: true });
        return;
      }
      const restored = hydrateStoredValue(JSON.parse(stored) as unknown);
      if (restored === null) {
        publish({
          ...snapshot,
          ready: true,
          error: 'invalid',
        });
        return;
      }
      publish({ ...snapshot, ...restored, ready: true });
    })
    .catch(() => {
      publish({
        ...snapshot,
        ready: true,
        error: 'load',
      });
    });
}

function retryStorage() {
  if (snapshot.error === 'save') {
    void persist(snapshot);
    return;
  }
  hydrationStarted = false;
  publish({ ...snapshot, ready: false, error: null });
  hydrate();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  hydrate();
  return () => listeners.delete(listener);
}

export const atlasProgressActions: Omit<AtlasProgressStore, keyof StoreSnapshot> = {
  startLesson(lessonId) {
    const lesson = atlasCurriculum.lessons.find((item) => item.id === lessonId);
    if (
      lesson === undefined ||
      !isLessonUnlocked(atlasCurriculum, snapshot.progress, lesson)
    ) {
      return;
    }
    const canResume =
      snapshot.session?.lessonId === lessonId && snapshot.session.phase !== 'summary';
    void persist({
      ...snapshot,
      session: canResume ? snapshot.session : createLessonSession(lessonId),
      lastCompletion: canResume ? snapshot.lastCompletion : null,
    });
  },
  revealSign(signId) {
    if (snapshot.session === null) return;
    void persist({
      ...snapshot,
      session: revealSign(snapshot.session, signId),
    });
  },
  answerExercise(exerciseId, choiceId, correct) {
    if (snapshot.session === null) return;
    const alreadyAnswered = snapshot.session.answers.some(
      (answer) => answer.exerciseId === exerciseId,
    );
    void persist({
      ...snapshot,
      session: answerExercise(snapshot.session, exerciseId, choiceId, correct),
    });
    if (!alreadyAnswered) {
      enqueueAtlasProgressEvent({
        type: 'exercise_answered',
        lessonId: snapshot.session.lessonId,
        exerciseId,
        answerId: choiceId,
        correct,
      });
    }
  },
  advanceStudy(lesson) {
    if (snapshot.session === null) return;
    void persist({
      ...snapshot,
      session: advanceStudy(snapshot.session, lesson.signIds.length),
    });
  },
  advanceExercise(lesson) {
    if (snapshot.session === null) return;
    const currentExerciseId = lesson.exerciseIds[snapshot.session.exerciseIndex];
    if (
      currentExerciseId === undefined ||
      !snapshot.session.answers.some((answer) => answer.exerciseId === currentExerciseId)
    ) {
      return;
    }
    const session = advanceExercise(snapshot.session, lesson.exerciseIds.length);
    if (session.phase !== 'summary' || snapshot.session.phase === 'summary') {
      void persist({ ...snapshot, session });
      return;
    }
    const { progress, completion } = computeLessonCompletion({
      progress: snapshot.progress,
      curriculum: atlasCurriculum,
      lesson,
      session: snapshot.session,
    });
    void persist({ ...snapshot, session, progress, lastCompletion: completion });
    enqueueAtlasProgressEvent({
      type: 'lesson_completed',
      lessonId: lesson.id,
      completedAt: todayIsoDay(),
    });
    enqueueAtlasProgressEvent({
      type: 'xp_earned',
      lessonId: lesson.id,
      amount: completion.xpGained,
    });
  },
  leaveLesson() {
    void persist({ ...snapshot, session: null, lastCompletion: null });
  },
  retryStorage,
};

export const atlasProgressSyncQueue = createAtlasProgressQueue({
  storage: AsyncStorage,
  createEventId: () => Crypto.randomUUID(),
});

export async function refreshAtlasProgressSyncStatus(): Promise<void> {
  try {
    const entries = await atlasProgressSyncQueue.all();
    publish({
      ...snapshot,
      syncPendingCount: entries.filter((entry) => entry.status === 'pending')
        .length,
      syncRejectedCount: entries.filter((entry) => entry.status === 'rejected')
        .length,
      syncStorageError: false,
    });
  } catch {
    publish({
      ...snapshot,
      syncPendingCount: Math.max(1, snapshot.syncPendingCount),
      syncStorageError: true,
    });
  }
}

let online = true;
const connectivityListeners = new Set<(online: boolean) => void>();

function updateOnline(nextOnline: boolean) {
  if (online === nextOnline) return;
  online = nextOnline;
  connectivityListeners.forEach((listener) => listener(online));
}

export function setAtlasProgressOnline(nextOnline: boolean): void {
  updateOnline(nextOnline);
}

const atlasProgressConnectivity = {
  isOnline: () => online,
  subscribe(listener: (online: boolean) => void) {
    connectivityListeners.add(listener);
    const subscription = Network.addNetworkStateListener((state) => {
      updateOnline(
        state.isInternetReachable ?? state.isConnected ?? true,
      );
    });
    return () => {
      connectivityListeners.delete(listener);
      subscription.remove();
    };
  },
};

export const atlasProgressSyncClient = createAtlasProgressSyncClient({
  baseUrl: API_BASE_URL,
  fetch: countingFetch,
  queue: atlasProgressSyncQueue,
  connectivity: atlasProgressConnectivity,
  async applyProgress(remoteProgress) {
    const progress = mergeAtlasProgress(snapshot.progress, remoteProgress);
    await persist({
      progress,
      session: snapshot.session,
      lastCompletion: snapshot.lastCompletion,
    });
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

function enqueueAtlasProgressEvent(event: NewAtlasProgressSyncEvent): void {
  const enqueue = syncSessionActive
    ? atlasProgressSyncClient.enqueue(event)
    : atlasProgressSyncQueue.enqueue(event);
  void enqueue.then(
    () => refreshAtlasProgressSyncStatus(),
    () => {
      publish({
        ...snapshot,
        syncPendingCount: Math.max(1, snapshot.syncPendingCount),
        syncStorageError: true,
      });
    },
  );
}

export function useAtlasProgress(): StoreSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => INITIAL,
  );
}
