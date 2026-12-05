import { describe, expect, it } from "vitest";
import {
  ATLAS_PROGRESS_QUEUE_STORAGE_KEY,
  AtlasProgressQueueStorageError,
  createAtlasProgressQueue,
  type AtlasProgressQueueStorage,
  type NewAtlasProgressSyncEvent,
} from "./progress-queue";

class MemoryStorage implements AtlasProgressQueueStorage {
  readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

const event: NewAtlasProgressSyncEvent = {
  type: "lesson_completed",
  lessonId: "greetings-1",
  completedAt: "2026-12-05",
  xpGained: 25,
};

describe("createAtlasProgressQueue", () => {
  it("persists an event before returning and restores it after a restart", async () => {
    const storage = new MemoryStorage();
    const queue = createAtlasProgressQueue({
      storage,
      createEventId: () => "c902ce6e-a02c-44da-a74a-35d610625e80",
      now: () => "2026-12-05T12:00:00.000Z",
    });

    const created = await queue.enqueue(event);
    expect(storage.values.has(ATLAS_PROGRESS_QUEUE_STORAGE_KEY)).toBe(true);

    const restarted = createAtlasProgressQueue({ storage });
    expect(await restarted.pending()).toEqual([created]);
  });

  it("returns the same event id until the server acknowledges it", async () => {
    const queue = createAtlasProgressQueue({
      storage: new MemoryStorage(),
      createEventId: () => "c902ce6e-a02c-44da-a74a-35d610625e80",
      now: () => "2026-12-05T12:00:00.000Z",
    });

    const created = await queue.enqueue(event);
    expect(await queue.pending()).toEqual([created]);
    expect(await queue.pending()).toEqual([created]);
    await queue.acknowledge([created.eventId]);
    expect(await queue.pending()).toEqual([]);
  });

  it("does not overwrite an existing event when an id generator collides", async () => {
    const queue = createAtlasProgressQueue({
      storage: new MemoryStorage(),
      createEventId: () => "c902ce6e-a02c-44da-a74a-35d610625e80",
      now: () => "2026-12-05T12:00:00.000Z",
    });
    const created = await queue.enqueue(event);

    await expect(queue.enqueue(event)).rejects.toThrow("already queued");
    expect(await queue.pending()).toEqual([created]);
  });

  it("keeps permanently rejected events stored and excludes them from retries", async () => {
    const queue = createAtlasProgressQueue({
      storage: new MemoryStorage(),
      createEventId: () => "c902ce6e-a02c-44da-a74a-35d610625e80",
      now: () => "2026-12-05T12:00:00.000Z",
    });
    const created = await queue.enqueue(event);

    await queue.markRejected([
      { eventId: created.eventId, code: "invalid_event" },
    ]);
    expect(await queue.pending()).toEqual([]);
    expect(await queue.all()).toEqual([
      {
        event: created,
        status: "rejected",
        code: "invalid_event",
      },
    ]);

    await queue.retryRejected([created.eventId]);
    expect(await queue.pending()).toEqual([created]);
  });

  it("surfaces corrupted storage instead of silently clearing queued events", async () => {
    const storage = new MemoryStorage();
    storage.values.set(ATLAS_PROGRESS_QUEUE_STORAGE_KEY, "{");
    const queue = createAtlasProgressQueue({ storage });

    await expect(queue.pending()).rejects.toBeInstanceOf(
      AtlasProgressQueueStorageError,
    );
    expect(storage.values.get(ATLAS_PROGRESS_QUEUE_STORAGE_KEY)).toBe("{");
  });

  it("rejects batch limits outside the contract bound", async () => {
    const queue = createAtlasProgressQueue({ storage: new MemoryStorage() });
    await expect(queue.pending(0)).rejects.toThrow(RangeError);
  });
});
