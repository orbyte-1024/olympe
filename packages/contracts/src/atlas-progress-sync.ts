import { z } from "zod";
import { isoDaySchema, userAtlasProgressSchema } from "./atlas";

export const ATLAS_PROGRESS_SYNC_BATCH_LIMIT = 100;

const syncEventMetadata = {
  eventId: z.uuid(),
  occurredAt: z.iso.datetime(),
};

export const atlasProgressSyncEventSchema = z.discriminatedUnion("type", [
  z
    .object({
      ...syncEventMetadata,
      type: z.literal("lesson_completed"),
      lessonId: z.string().min(1),
      completedAt: isoDaySchema,
      xpGained: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      ...syncEventMetadata,
      type: z.literal("exercise_answered"),
      lessonId: z.string().min(1),
      exerciseId: z.string().min(1),
      answerId: z.string().min(1),
      correct: z.boolean(),
    })
    .strict(),
  z
    .object({
      ...syncEventMetadata,
      type: z.literal("xp_earned"),
      lessonId: z.string().min(1),
      amount: z.number().int().min(0),
    })
    .strict(),
]);
export type AtlasProgressSyncEvent = z.infer<
  typeof atlasProgressSyncEventSchema
>;

export const atlasProgressReadRequestSchema = z
  .object({
    sinceVersion: z.number().int().min(0).optional(),
  })
  .strict();
export type AtlasProgressReadRequest = z.infer<
  typeof atlasProgressReadRequestSchema
>;

export const atlasProgressReadResponseSchema = z
  .object({
    progress: userAtlasProgressSchema,
    serverVersion: z.number().int().min(0),
    updatedAt: z.iso.datetime(),
  })
  .strict();
export type AtlasProgressReadResponse = z.infer<
  typeof atlasProgressReadResponseSchema
>;

export const atlasProgressSyncBatchSchema = z
  .object({
    baseVersion: z.number().int().min(0),
    events: z
      .array(atlasProgressSyncEventSchema)
      .min(1)
      .max(ATLAS_PROGRESS_SYNC_BATCH_LIMIT),
  })
  .strict()
  .superRefine((batch, ctx) => {
    const seen = new Set<string>();
    for (const [index, event] of batch.events.entries()) {
      if (seen.has(event.eventId)) {
        ctx.addIssue({
          code: "custom",
          path: ["events", index, "eventId"],
          message: `Duplicate event id "${event.eventId}".`,
        });
      }
      seen.add(event.eventId);
    }
  });
export type AtlasProgressSyncBatch = z.infer<
  typeof atlasProgressSyncBatchSchema
>;

export const atlasProgressSyncResponseSchema = z
  .object({
    acknowledgedEventIds: z.array(z.uuid()),
    rejectedEvents: z.array(
      z
        .object({
          eventId: z.uuid(),
          code: z.enum([
            "invalid_event",
            "unsupported_event",
            "stale_reference",
          ]),
        })
        .strict(),
    ),
    progress: userAtlasProgressSchema,
    serverVersion: z.number().int().min(0),
    syncedAt: z.iso.datetime(),
  })
  .strict()
  .superRefine((response, ctx) => {
    const acknowledged = new Set(response.acknowledgedEventIds);
    if (acknowledged.size !== response.acknowledgedEventIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["acknowledgedEventIds"],
        message: "Acknowledged event ids must be unique.",
      });
    }

    const rejected = new Set<string>();
    for (const [index, item] of response.rejectedEvents.entries()) {
      if (rejected.has(item.eventId)) {
        ctx.addIssue({
          code: "custom",
          path: ["rejectedEvents", index, "eventId"],
          message: `Duplicate rejected event id "${item.eventId}".`,
        });
      }
      if (acknowledged.has(item.eventId)) {
        ctx.addIssue({
          code: "custom",
          path: ["rejectedEvents", index, "eventId"],
          message: `Event id "${item.eventId}" cannot be both acknowledged and rejected.`,
        });
      }
      rejected.add(item.eventId);
    }
  });
export type AtlasProgressSyncResponse = z.infer<
  typeof atlasProgressSyncResponseSchema
>;

export const atlasProgressSyncErrorSchema = z
  .object({
    error: z.enum([
      "unauthorized",
      "invalid_request",
      "rate_limited",
      "server_error",
    ]),
    retryAfterSeconds: z.number().int().positive().optional(),
  })
  .strict();
export type AtlasProgressSyncError = z.infer<
  typeof atlasProgressSyncErrorSchema
>;
