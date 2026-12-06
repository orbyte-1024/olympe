import "../db/env";
import { atlasCurriculum, initialProgress } from "@olympe/atlas";
import type { AtlasProgressSyncEvent } from "@olympe/contracts";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, db } from "../db/client";
import { users } from "../db/schema";
import { applyEvent, maxLessonXp, readAtlasProgress, syncAtlasProgress } from "./atlas-sync";

const lesson = atlasCurriculum.lessons[0]!;
const exercise = atlasCurriculum.exercises.find(
  (item): item is Extract<typeof item, { correctChoiceId: string }> => lesson.exerciseIds.includes(item.id) && item.type !== "match-pairs",
)!;
const wrongChoice = exercise.choices.find((choice) => choice.id !== exercise.correctChoiceId)!;
const meta = () => ({ eventId: randomUUID(), occurredAt: "2026-12-06T10:00:00.000Z" });
const TODAY = "2026-12-06";

function applied(event: AtlasProgressSyncEvent, progress = initialProgress()) {
  const outcome = applyEvent(progress, event, atlasCurriculum, TODAY);
  if ("rejected" in outcome) throw new Error(`rejected: ${outcome.rejected}`);
  return outcome.progress;
}

describe("applyEvent", () => {
  it("completes a lesson once, starts the streak and queues its signs for review", () => {
    const event = { ...meta(), type: "lesson_completed", lessonId: lesson.id, completedAt: TODAY } as const;
    const once = applied(event);
    const twice = applied(event, once);
    expect(twice.completedLessonIds).toEqual([lesson.id]);
    expect(twice.streak).toEqual({ current: 1, longest: 1, lastCompletedDate: TODAY });
    expect(twice.reviewQueue.map((item) => item.signId).sort()).toEqual([...new Set(lesson.signIds)].sort());
  });

  it("keeps the streak when an older day arrives late from another device", () => {
    const today = applied({ ...meta(), type: "lesson_completed", lessonId: lesson.id, completedAt: TODAY });
    const late = applied({ ...meta(), type: "lesson_completed", lessonId: lesson.id, completedAt: "2026-12-01" }, today);
    expect(late.streak).toEqual(today.streak);
  });

  it("judges answers from the curriculum, not from the client", () => {
    const base = { ...meta(), type: "exercise_answered", lessonId: lesson.id, exerciseId: exercise.id } as const;
    expect(applied({ ...base, answerId: exercise.correctChoiceId, correct: false }).mastery[exercise.signId]).toBe(0.75);
    expect(applied({ ...base, answerId: wrongChoice.id, correct: true }).mastery[exercise.signId]).toBe(0.25);
  });

  it("adds XP up to what the lesson can award and refuses more", () => {
    const cap = maxLessonXp(atlasCurriculum, lesson.id);
    expect(cap).toBeGreaterThan(0);
    expect(applied({ ...meta(), type: "xp_earned", lessonId: lesson.id, amount: cap }).xp).toBe(cap);
    expect(applyEvent(initialProgress(), { ...meta(), type: "xp_earned", lessonId: lesson.id, amount: cap + 1 }, atlasCurriculum, TODAY)).toEqual({
      rejected: "invalid_event",
    });
  });

  it("refuses unknown lessons and exercises, unknown answers and far-future days", () => {
    const reject = (event: AtlasProgressSyncEvent) => applyEvent(initialProgress(), event, atlasCurriculum, TODAY);
    expect(reject({ ...meta(), type: "xp_earned", lessonId: "nope", amount: 1 })).toEqual({ rejected: "stale_reference" });
    expect(reject({ ...meta(), type: "exercise_answered", lessonId: lesson.id, exerciseId: "nope", answerId: "a", correct: true })).toEqual({
      rejected: "stale_reference",
    });
    expect(reject({ ...meta(), type: "exercise_answered", lessonId: lesson.id, exerciseId: exercise.id, answerId: "nope", correct: true })).toEqual({
      rejected: "invalid_event",
    });
    expect(reject({ ...meta(), type: "lesson_completed", lessonId: lesson.id, completedAt: "2026-12-09" })).toEqual({ rejected: "invalid_event" });
  });
});

describe.skipIf(!process.env.DATABASE_URL)("Atlas progress storage", () => {
  const id = randomUUID();

  afterAll(async () => {
    await db().delete(users).where(eq(users.id, id));
    await closeDb();
  });

  it("applies a batch once, answers a replay the same way and bumps the version", async () => {
    await db().insert(users).values({ id, name: "Test Learner", email: `${id}@example.invalid` });
    expect(await readAtlasProgress(id)).toMatchObject({ serverVersion: 0, progress: initialProgress() });

    const good = { ...meta(), type: "xp_earned", lessonId: lesson.id, amount: 10 } as const;
    const bad = { ...meta(), type: "xp_earned", lessonId: "nope", amount: 10 } as const;
    const first = await syncAtlasProgress(id, { baseVersion: 0, events: [good, bad] });
    expect(first).toMatchObject({
      acknowledgedEventIds: [good.eventId],
      rejectedEvents: [{ eventId: bad.eventId, code: "stale_reference" }],
      serverVersion: 1,
    });
    expect(first.progress.xp).toBe(10);

    const replay = await syncAtlasProgress(id, { baseVersion: 0, events: [good, bad] });
    expect(replay).toMatchObject({ acknowledgedEventIds: [good.eventId], rejectedEvents: [{ eventId: bad.eventId }], serverVersion: 1 });
    expect(replay.progress.xp).toBe(10);
    expect((await readAtlasProgress(id)).progress.xp).toBe(10);
  }, 30_000);
});
