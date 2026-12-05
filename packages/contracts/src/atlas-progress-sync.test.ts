import { describe, expect, it } from "vitest";
import {
  atlasProgressReadRequestSchema,
  atlasProgressReadResponseSchema,
  atlasProgressSyncBatchSchema,
  atlasProgressSyncErrorSchema,
  atlasProgressSyncResponseSchema,
} from "./atlas-progress-sync";
import { userAtlasProgressSchema } from "./atlas";

const timestamp = "2026-12-05T12:00:00.000Z";
const eventId = "c902ce6e-a02c-44da-a74a-35d610625e80";

const validEvents = [
  {
    eventId,
    occurredAt: timestamp,
    type: "lesson_completed",
    lessonId: "greetings-1",
    completedAt: "2026-12-05",
    xpGained: 25,
  },
  {
    eventId: "d9fd7860-8ff3-4521-a930-675cd8f7e265",
    occurredAt: timestamp,
    type: "exercise_answered",
    lessonId: "greetings-1",
    exerciseId: "hello-choice",
    answerId: "choice-hello",
    correct: true,
  },
  {
    eventId: "d1722625-fb09-4afe-b95f-759d3ddb17d4",
    occurredAt: timestamp,
    type: "xp_earned",
    lessonId: "greetings-1",
    amount: 25,
  },
] as const;

const progress = {
  xp: 25,
  level: 1,
  streak: { current: 1, longest: 1, lastCompletedDate: "2026-12-05" },
  completedLessonIds: ["greetings-1"],
  mastery: { hello: 0.75 },
  reviewQueue: [
    { signId: "hello", dueAt: "2026-12-06", intervalDays: 1, ease: 2.5, reps: 0 },
  ],
};

describe("Atlas progress sync contracts", () => {
  it("accepts each supported event and a bounded batch", () => {
    expect(
      atlasProgressSyncBatchSchema.safeParse({
        baseVersion: 4,
        events: validEvents,
      }).success,
    ).toBe(true);
  });

  it("rejects malformed, negative, and duplicate events", () => {
    expect(
      atlasProgressSyncBatchSchema.safeParse({
        baseVersion: 0,
        events: [{ ...validEvents[0], eventId: "not-a-uuid" }],
      }).success,
    ).toBe(false);
    expect(
      atlasProgressSyncBatchSchema.safeParse({
        baseVersion: 0,
        events: [{ ...validEvents[0], xpGained: -1 }],
      }).success,
    ).toBe(false);
    expect(
      atlasProgressSyncBatchSchema.safeParse({
        baseVersion: 0,
        events: [validEvents[0], validEvents[0]],
      }).success,
    ).toBe(false);
  });

  it("validates optional version reads and the returned progress snapshot", () => {
    expect(atlasProgressReadRequestSchema.safeParse({}).success).toBe(true);
    expect(
      atlasProgressReadRequestSchema.safeParse({ sinceVersion: -1 }).success,
    ).toBe(false);
    expect(
      atlasProgressReadResponseSchema.safeParse({
        progress,
        serverVersion: 5,
        updatedAt: timestamp,
      }).success,
    ).toBe(true);
    expect(userAtlasProgressSchema.safeParse(progress).success).toBe(true);
  });

  it("rejects a response that both acknowledges and rejects an event", () => {
    expect(
      atlasProgressSyncResponseSchema.safeParse({
        acknowledgedEventIds: [eventId],
        rejectedEvents: [{ eventId, code: "invalid_event" }],
        progress,
        serverVersion: 5,
        syncedAt: timestamp,
      }).success,
    ).toBe(false);
  });

  it("validates retryable server error details", () => {
    expect(
      atlasProgressSyncErrorSchema.safeParse({
        error: "rate_limited",
        retryAfterSeconds: 30,
      }).success,
    ).toBe(true);
    expect(
      atlasProgressSyncErrorSchema.safeParse({
        error: "invalid_request",
        retryAfterSeconds: -1,
      }).success,
    ).toBe(false);
  });
});
