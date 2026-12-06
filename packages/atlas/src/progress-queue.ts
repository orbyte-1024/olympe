import {
  ATLAS_PROGRESS_SYNC_BATCH_LIMIT,
  atlasProgressSyncEventSchema,
  type AtlasProgressSyncEvent,
  type AtlasProgressSyncResponse,
} from "@olympe/contracts";
import { z } from "zod";

export const ATLAS_PROGRESS_QUEUE_STORAGE_KEY = "atlas:progress:sync-queue";

export type AtlasProgressQueueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

type EventPayload<Event = AtlasProgressSyncEvent> = Event extends {
  eventId: string;
  occurredAt: string;
}
  ? Omit<Event, "eventId" | "occurredAt">
  : never;

export type NewAtlasProgressSyncEvent = EventPayload;

const rejectedCodeSchema = z.enum([
  "invalid_event",
  "unsupported_event",
  "stale_reference",
]);

const queuedEventSchema = z.discriminatedUnion("status", [
  z
    .object({
      event: atlasProgressSyncEventSchema,
      status: z.literal("pending"),
    })
    .strict(),
  z
    .object({
      event: atlasProgressSyncEventSchema,
      status: z.literal("rejected"),
      code: rejectedCodeSchema,
    })
    .strict(),
]);

export type AtlasProgressQueueEntry = z.infer<typeof queuedEventSchema>;

const queueSnapshotSchema = z
  .array(queuedEventSchema)
  .superRefine((entries, ctx) => {
    const seen = new Set<string>();
    for (const [index, entry] of entries.entries()) {
      if (seen.has(entry.event.eventId)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "event", "eventId"],
          message: `Duplicate queued event id "${entry.event.eventId}".`,
        });
      }
      seen.add(entry.event.eventId);
    }
  });

export type AtlasProgressQueueOptions = {
  storage: AtlasProgressQueueStorage;
  key?: string;
  createEventId?: () => string;
  now?: () => string;
};

export class AtlasProgressQueueStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AtlasProgressQueueStorageError";
  }
}

function defaultEventId(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID !== "function") {
    throw new Error(
      "Provide createEventId when crypto.randomUUID is unavailable.",
    );
  }
  return cryptoApi.randomUUID();
}

function cloneEntry(entry: AtlasProgressQueueEntry): AtlasProgressQueueEntry {
  return { ...entry, event: { ...entry.event } };
}

export function createAtlasProgressQueue({
  storage,
  key = ATLAS_PROGRESS_QUEUE_STORAGE_KEY,
  createEventId = defaultEventId,
  now = () => new Date().toISOString(),
}: AtlasProgressQueueOptions) {
  let entries: AtlasProgressQueueEntry[] | undefined;
  let writeChain: Promise<void> = Promise.resolve();

  async function loadEntries(): Promise<AtlasProgressQueueEntry[]> {
    if (entries !== undefined) return entries;
    const stored = await storage.getItem(key);
    if (stored === null) {
      entries = [];
      return entries;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stored);
    } catch {
      parsedJson = undefined;
    }
    const parsed = queueSnapshotSchema.safeParse(parsedJson);
    if (!parsed.success) {
      try {
        await storage.setItem(`${key}:corrupt`, stored);
        await storage.setItem(key, JSON.stringify([]));
      } catch (error) {
        throw new AtlasProgressQueueStorageError(
          "Could not back up the corrupt Atlas progress queue.",
          { cause: error },
        );
      }
      entries = [];
      return entries;
    }
    entries = parsed.data;
    return entries;
  }

  async function serialize<T>(operation: () => Promise<T>): Promise<T> {
    const result = writeChain.then(operation, operation);
    writeChain = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async function persist(next: AtlasProgressQueueEntry[]): Promise<void> {
    await storage.setItem(key, JSON.stringify(next));
    entries = next;
  }

  return {
    enqueue(payload: NewAtlasProgressSyncEvent): Promise<AtlasProgressSyncEvent> {
      return serialize(async () => {
        const event = atlasProgressSyncEventSchema.parse({
          ...payload,
          eventId: createEventId(),
          occurredAt: now(),
        });
        const current = await loadEntries();
        if (current.some((entry) => entry.event.eventId === event.eventId)) {
          throw new Error(
            `Atlas progress event id "${event.eventId}" is already queued.`,
          );
        }
        await persist([...current, { event, status: "pending" }]);
        return event;
      });
    },

    pending(
      limit = ATLAS_PROGRESS_SYNC_BATCH_LIMIT,
    ): Promise<AtlasProgressSyncEvent[]> {
      if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > ATLAS_PROGRESS_SYNC_BATCH_LIMIT
      ) {
        return Promise.reject(
          new RangeError(
            `Queue batch limit must be an integer from 1 to ${ATLAS_PROGRESS_SYNC_BATCH_LIMIT}.`,
          ),
        );
      }
      return serialize(async () =>
        (await loadEntries())
          .filter((entry) => entry.status === "pending")
          .slice(0, limit)
          .map((entry) => ({ ...entry.event })),
      );
    },

    all(): Promise<AtlasProgressQueueEntry[]> {
      return serialize(async () =>
        (await loadEntries()).map(cloneEntry),
      );
    },

    acknowledge(eventIds: readonly string[]): Promise<void> {
      return serialize(async () => {
        const acknowledged = new Set(eventIds);
        const current = await loadEntries();
        const next = current.filter(
          (entry) => !acknowledged.has(entry.event.eventId),
        );
        if (next.length !== current.length) await persist(next);
      });
    },

    markRejected(
      rejectedEvents: AtlasProgressSyncResponse["rejectedEvents"],
    ): Promise<void> {
      return serialize(async () => {
        const rejectedById = new Map(
          rejectedEvents.map(({ eventId, code }) => [eventId, code]),
        );
        const current = await loadEntries();
        let changed = false;
        const next = current.map((entry) => {
          const code = rejectedById.get(entry.event.eventId);
          if (code === undefined || entry.status === "rejected") return entry;
          changed = true;
          return { event: entry.event, status: "rejected" as const, code };
        });
        if (changed) await persist(next);
      });
    },

    retryRejected(eventIds: readonly string[]): Promise<void> {
      return serialize(async () => {
        const selected = new Set(eventIds);
        const current = await loadEntries();
        let changed = false;
        const next = current.map((entry) => {
          if (
            entry.status !== "rejected" ||
            !selected.has(entry.event.eventId)
          ) {
            return entry;
          }
          changed = true;
          return { event: entry.event, status: "pending" as const };
        });
        if (changed) await persist(next);
      });
    },
  };
}
