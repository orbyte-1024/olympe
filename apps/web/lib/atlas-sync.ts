import {
  atlasCurriculum,
  calculateXp,
  createReviewItem,
  daysBetween,
  initialProgress,
  levelForXp,
  todayIsoDay,
  updateStreak,
} from "@olympe/atlas";
import type {
  AtlasCurriculum,
  AtlasProgressReadResponse,
  AtlasProgressSyncBatch,
  AtlasProgressSyncEvent,
  AtlasProgressSyncResponse,
  SignDifficulty,
  UserAtlasProgress,
} from "@olympe/contracts";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db/client";
import { atlasProgress, atlasProgressEvents } from "../db/schema";

type RejectedCode = AtlasProgressSyncResponse["rejectedEvents"][number]["code"];

/** Most XP one lesson can award: every exercise right, at its hardest sign. */
export function maxLessonXp(curriculum: AtlasCurriculum, lessonId: string): number {
  const lesson = curriculum.lessons.find((item) => item.id === lessonId);
  if (!lesson) return 0;
  const difficulty = lesson.signIds.reduce<SignDifficulty>((max, signId) => {
    const sign = curriculum.signs.find((item) => item.id === signId);
    return sign && sign.difficulty > max ? sign.difficulty : max;
  }, 1);
  const total = lesson.exerciseIds.length;
  return calculateXp({ correctAnswers: total, totalAnswers: total, difficulty });
}

/**
 * Applies one event to the canonical progress, or says why it is refused. The server never
 * trusts the client's arithmetic: correctness comes from the curriculum and XP is capped by it.
 */
export function applyEvent(
  progress: UserAtlasProgress,
  event: AtlasProgressSyncEvent,
  curriculum: AtlasCurriculum = atlasCurriculum,
  today: string = todayIsoDay(new Date(), "UTC"),
): { progress: UserAtlasProgress } | { rejected: RejectedCode } {
  const lesson = curriculum.lessons.find((item) => item.id === event.lessonId);
  if (!lesson) return { rejected: "stale_reference" };

  switch (event.type) {
    case "lesson_completed": {
      // A day ahead of UTC is a real time zone; further is a wrong clock or a forged event.
      if (daysBetween(today, event.completedAt) > 1) return { rejected: "invalid_event" };
      const last = progress.streak.lastCompletedDate;
      // An older day replayed from another device must not reset the current streak.
      const streak = last !== null && event.completedAt < last ? progress.streak : updateStreak(progress.streak, event.completedAt);
      const reviewQueue = [...progress.reviewQueue];
      for (const signId of lesson.signIds) {
        if (!reviewQueue.some((item) => item.signId === signId)) reviewQueue.push(createReviewItem(signId, event.completedAt));
      }
      const completedLessonIds = progress.completedLessonIds.includes(lesson.id)
        ? progress.completedLessonIds
        : [...progress.completedLessonIds, lesson.id];
      return { progress: { ...progress, streak, reviewQueue, completedLessonIds } };
    }
    case "exercise_answered": {
      const exercise = curriculum.exercises.find((item) => item.id === event.exerciseId);
      if (!exercise || !lesson.exerciseIds.includes(exercise.id)) return { rejected: "stale_reference" };
      // Pair matching has no single answer and no sign to master, as in the lesson player.
      if (exercise.type === "match-pairs") return { progress };
      if (!exercise.choices.some((choice) => choice.id === event.answerId)) return { rejected: "invalid_event" };
      const correct = event.answerId === exercise.correctChoiceId;
      const mastery = { ...progress.mastery };
      mastery[exercise.signId] = Math.min(1, (mastery[exercise.signId] ?? 0) + (correct ? 0.75 : 0.25));
      return { progress: { ...progress, mastery } };
    }
    case "xp_earned": {
      if (event.amount > maxLessonXp(curriculum, lesson.id)) return { rejected: "invalid_event" };
      const xp = progress.xp + event.amount;
      return { progress: { ...progress, xp, level: levelForXp(xp) } };
    }
  }
}

type ProgressRow = typeof atlasProgress.$inferSelect;

function toProgress(row: ProgressRow | undefined): UserAtlasProgress {
  if (!row) return initialProgress();
  return {
    xp: row.xp,
    level: row.level,
    streak: { current: row.streakCurrent, longest: row.streakLongest, lastCompletedDate: row.lastCompletedDate },
    completedLessonIds: row.completedLessonIds,
    mastery: row.mastery,
    reviewQueue: row.reviewQueue,
  };
}

function toColumns(progress: UserAtlasProgress) {
  return {
    xp: progress.xp,
    level: progress.level,
    streakCurrent: progress.streak.current,
    streakLongest: progress.streak.longest,
    lastCompletedDate: progress.streak.lastCompletedDate,
    completedLessonIds: progress.completedLessonIds,
    mastery: progress.mastery,
    reviewQueue: progress.reviewQueue,
  };
}

export async function readAtlasProgress(userId: string): Promise<AtlasProgressReadResponse> {
  const [row] = await db().select().from(atlasProgress).where(eq(atlasProgress.userId, userId)).limit(1);
  return { progress: toProgress(row), serverVersion: row?.version ?? 0, updatedAt: (row?.updatedAt ?? new Date()).toISOString() };
}

/**
 * Applies a batch in one transaction: the progress row is locked, each new event id is
 * recorded with its outcome, and a replayed id returns its first outcome without being applied
 * again. `baseVersion` needs no check: events are applied to the current row, never a snapshot.
 */
export async function syncAtlasProgress(userId: string, batch: AtlasProgressSyncBatch): Promise<AtlasProgressSyncResponse> {
  return db().transaction(async (tx) => {
    await tx.insert(atlasProgress).values({ userId }).onConflictDoNothing();
    const [row] = await tx.select().from(atlasProgress).where(eq(atlasProgress.userId, userId)).for("update");
    const seen = new Map(
      (
        await tx
          .select({ eventId: atlasProgressEvents.eventId, rejectedCode: atlasProgressEvents.rejectedCode })
          .from(atlasProgressEvents)
          .where(
            and(
              eq(atlasProgressEvents.userId, userId),
              inArray(atlasProgressEvents.eventId, batch.events.map((event) => event.eventId)),
            ),
          )
      ).map((item) => [item.eventId, item.rejectedCode as RejectedCode | null]),
    );

    let progress = toProgress(row);
    const acknowledgedEventIds: string[] = [];
    const rejectedEvents: AtlasProgressSyncResponse["rejectedEvents"] = [];
    const recorded: (typeof atlasProgressEvents.$inferInsert)[] = [];
    for (const event of batch.events) {
      const previous = seen.get(event.eventId);
      if (previous !== undefined) {
        if (previous === null) acknowledgedEventIds.push(event.eventId);
        else rejectedEvents.push({ eventId: event.eventId, code: previous });
        continue;
      }
      const outcome = applyEvent(progress, event);
      if ("rejected" in outcome) {
        rejectedEvents.push({ eventId: event.eventId, code: outcome.rejected });
      } else {
        progress = outcome.progress;
        acknowledgedEventIds.push(event.eventId);
      }
      recorded.push({ userId, eventId: event.eventId, type: event.type, rejectedCode: "rejected" in outcome ? outcome.rejected : null });
    }

    let version = row?.version ?? 0;
    if (recorded.length > 0) {
      await tx.insert(atlasProgressEvents).values(recorded);
      const [updated] = await tx
        .update(atlasProgress)
        .set({ ...toColumns(progress), version: sql`${atlasProgress.version} + 1` })
        .where(eq(atlasProgress.userId, userId))
        .returning({ version: atlasProgress.version });
      if (updated) version = updated.version;
    }
    return { acknowledgedEventIds, rejectedEvents, progress, serverVersion: version, syncedAt: new Date().toISOString() };
  });
}
