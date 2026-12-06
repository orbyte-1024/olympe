import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ATLAS_PROGRESS_QUEUE_STORAGE_KEY,
  createAtlasProgressQueue,
  type AtlasProgressQueueStorage,
  type NewAtlasProgressSyncEvent,
} from "./progress-queue";
import {
  AtlasProgressSyncClientError,
  createAtlasProgressSyncClient,
  type AtlasProgressSyncConnectivity,
} from "./progress-sync-client";

const firstEventId = "c902ce6e-a02c-44da-a74a-35d610625e80";
const secondEventId = "d9fd7860-8ff3-4521-a930-675cd8f7e265";
const timestamp = "2026-12-05T12:00:00.000Z";
const emptyProgress = {
  xp: 0,
  level: 1,
  streak: { current: 0, longest: 0, lastCompletedDate: null },
  completedLessonIds: [],
  mastery: {},
  reviewQueue: [],
};
const event: NewAtlasProgressSyncEvent = {
  type: "lesson_completed",
  lessonId: "greetings-1",
  completedAt: "2026-12-05",
};

class MemoryStorage implements AtlasProgressQueueStorage {
  private readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  hasQueue() {
    return this.values.has(ATLAS_PROGRESS_QUEUE_STORAGE_KEY);
  }
}

class FakeConnectivity implements AtlasProgressSyncConnectivity {
  private readonly listeners = new Set<(online: boolean) => void>();

  constructor(private online: boolean) {}

  isOnline() {
    return this.online;
  }

  subscribe(listener: (online: boolean) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setOnline(online: boolean) {
    this.online = online;
    for (const listener of this.listeners) listener(online);
  }

  setOnlineWithoutNotifying(online: boolean) {
    this.online = online;
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const readResponse = {
  progress: emptyProgress,
  serverVersion: 4,
  updatedAt: timestamp,
};

function syncResponse(acknowledgedEventIds: string[]) {
  return {
    acknowledgedEventIds,
    rejectedEvents: [],
    progress: {
      ...emptyProgress,
      xp: 25,
      completedLessonIds: ["greetings-1"],
    },
    serverVersion: 5,
    syncedAt: timestamp,
  };
}

function createQueue(storage = new MemoryStorage(), ids = [firstEventId]) {
  let index = 0;
  return createAtlasProgressQueue({
    storage,
    createEventId: () => ids[index++] ?? secondEventId,
    now: () => timestamp,
  });
}

function createClient({
  fetch,
  queue = createQueue(),
  connectivity = new FakeConnectivity(true),
  applyProgress = vi.fn(),
  retries = 0,
  retryDelayMs = 10,
  sleep = vi.fn(async () => {}),
}: {
  fetch: typeof globalThis.fetch;
  queue?: ReturnType<typeof createQueue>;
  connectivity?: FakeConnectivity;
  applyProgress?: (progress: typeof emptyProgress) => void | Promise<void>;
  retries?: number;
  retryDelayMs?: number;
  sleep?: (milliseconds: number, signal?: AbortSignal) => Promise<void>;
}) {
  return {
    client: createAtlasProgressSyncClient({
      baseUrl: "https://api.example.test/",
      fetch,
      queue,
      connectivity,
      applyProgress,
      retries,
      retryDelayMs,
      timeoutMs: 100,
      sleep,
    }),
    queue,
    connectivity,
    applyProgress,
  };
}

describe("createAtlasProgressSyncClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("pulls progress, posts a versioned batch, and removes only acknowledged events", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json(readResponse))
      .mockResolvedValueOnce(json(syncResponse([firstEventId])));
    const { client, queue, applyProgress } = createClient({ fetch });

    await client.enqueue(event);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    await vi.waitFor(async () => expect(await queue.pending()).toEqual([]));

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0]?.[0]).toBe(
      "https://api.example.test/api/atlas/progress",
    );
    expect(fetch.mock.calls[1]?.[0]).toBe(
      "https://api.example.test/api/atlas/progress/sync",
    );
    const requestBody = JSON.parse(
      String(fetch.mock.calls[1]?.[1]?.body),
    ) as { baseVersion: number; events: Array<{ eventId: string }> };
    expect(requestBody.baseVersion).toBe(4);
    expect(requestBody.events.map((queued) => queued.eventId)).toEqual([
      firstEventId,
    ]);
    expect(await queue.pending()).toEqual([]);
    expect(applyProgress).toHaveBeenCalledTimes(2);
  });

  it("keeps queued events without sending while offline", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const connectivity = new FakeConnectivity(false);
    const { client, queue } = createClient({ fetch, connectivity });

    await client.enqueue(event);
    await expect(client.sync()).resolves.toEqual({
      status: "offline",
      pendingCount: 1,
    });

    expect(fetch).not.toHaveBeenCalled();
    expect(await queue.pending()).toHaveLength(1);
  });

  it("resolves enqueue and reports sync failure while retaining the event", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json(readResponse))
      .mockResolvedValueOnce(json({ error: "server_error" }, 500))
      .mockResolvedValueOnce(json({ error: "server_error" }, 500));
    const connectivity = new FakeConnectivity(false);
    const { client, queue } = createClient({
      fetch,
      connectivity,
      retries: 1,
    });
    const onError = vi.fn();
    const stop = client.start(onError);

    connectivity.setOnlineWithoutNotifying(true);
    const created = await client.enqueue(event);
    expect(await queue.pending()).toEqual([created]);

    await vi.waitFor(async () => {
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "server", status: 500 }),
      );
    });

    expect(await queue.pending()).toEqual([created]);
    stop();
  });

  it("automatically flushes queued events when connectivity returns", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json(readResponse))
      .mockResolvedValueOnce(json(syncResponse([firstEventId])));
    const connectivity = new FakeConnectivity(false);
    const { client, queue } = createClient({ fetch, connectivity });
    const onError = vi.fn();

    await queue.enqueue(event);
    const stop = client.start(onError);
    expect(fetch).not.toHaveBeenCalled();

    connectivity.setOnline(true);
    await vi.waitFor(async () => {
      expect(await queue.pending()).toEqual([]);
    });
    stop();

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
  });

  it("retries a lost batch response with the same idempotency keys", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json(readResponse))
      .mockRejectedValueOnce(new TypeError("Connection lost after request"))
      .mockResolvedValueOnce(json(syncResponse([firstEventId])));
    const { client, queue } = createClient({ fetch, retries: 1 });

    await client.enqueue(event);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    await vi.waitFor(async () => expect(await queue.pending()).toEqual([]));

    const firstPost = JSON.parse(
      String(fetch.mock.calls[1]?.[1]?.body),
    ) as { events: Array<{ eventId: string }> };
    const retriedPost = JSON.parse(
      String(fetch.mock.calls[2]?.[1]?.body),
    ) as { events: Array<{ eventId: string }> };
    expect(firstPost.events.map((queued) => queued.eventId)).toEqual([
      firstEventId,
    ]);
    expect(retriedPost.events.map((queued) => queued.eventId)).toEqual([
      firstEventId,
    ]);
    expect(await queue.pending()).toEqual([]);
  });

  it("retries transient server failures with exponential backoff", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json({ error: "server_error" }, 503))
      .mockResolvedValueOnce(json(readResponse));
    const sleep = vi.fn(async () => {});
    const { client } = createClient({ fetch, retries: 1, sleep });

    await expect(client.sync()).resolves.toMatchObject({ status: "synced" });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(10, undefined);
  });

  it("leaves events queued after retry exhaustion", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(
      new TypeError("Network request failed"),
    );
    const { client, queue } = createClient({ fetch, retries: 1 });
    const created = await queue.enqueue(event);

    await expect(client.sync()).rejects.toMatchObject({
      kind: "offline",
    } satisfies Partial<AtlasProgressSyncClientError>);
    expect(await queue.pending()).toEqual([created]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retains rejected events while removing acknowledged events", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json(readResponse))
      .mockResolvedValueOnce(
        json({
          ...syncResponse([firstEventId]),
          rejectedEvents: [
            { eventId: secondEventId, code: "invalid_event" },
          ],
        }),
      );
    const { client, queue } = createClient({
      fetch,
      queue: createQueue(new MemoryStorage(), [firstEventId, secondEventId]),
    });
    const first = await queue.enqueue(event);
    const second = await queue.enqueue(event);

    const result = await client.sync();

    expect(result).toMatchObject({
      acknowledgedCount: 1,
      rejectedCount: 1,
      pendingCount: 0,
    });
    expect(await queue.all()).toEqual([
      {
        event: second,
        status: "rejected",
        code: "invalid_event",
      },
    ]);
    expect(first.eventId).toBe(firstEventId);
  });

  it("rejects acknowledgments for events that were not sent", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(json(readResponse))
      .mockResolvedValueOnce(json(syncResponse([secondEventId])));
    const { client, queue } = createClient({ fetch });
    const created = await queue.enqueue(event);

    await expect(client.sync()).rejects.toMatchObject({
      kind: "invalid_response",
    });
    expect(await queue.pending()).toEqual([created]);
  });
});
