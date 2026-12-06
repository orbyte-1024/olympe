import {
  atlasProgressReadResponseSchema,
  atlasProgressSyncBatchSchema,
  atlasProgressSyncErrorSchema,
  atlasProgressSyncResponseSchema,
  type AtlasProgressSyncError,
  type UserAtlasProgress,
} from "@olympe/contracts";
import type { createAtlasProgressQueue } from "./progress-queue";

type AtlasProgressQueue = ReturnType<typeof createAtlasProgressQueue>;

export type AtlasProgressSyncErrorKind =
  | "offline"
  | "timeout"
  | "rate_limited"
  | "server"
  | "unauthorized"
  | "bad_request"
  | "invalid_response";

export class AtlasProgressSyncClientError extends Error {
  constructor(
    readonly kind: AtlasProgressSyncErrorKind,
    readonly status?: number,
    readonly retryAfterSeconds?: number,
    options?: ErrorOptions,
  ) {
    super(`atlas_progress_sync_${kind}`, options);
    this.name = "AtlasProgressSyncClientError";
  }
}

export type AtlasProgressSyncConnectivity = {
  isOnline(): boolean;
  subscribe(listener: (online: boolean) => void): () => void;
};

export type AtlasProgressSyncResult =
  | { status: "offline"; pendingCount: number }
  | {
      status: "synced";
      acknowledgedCount: number;
      rejectedCount: number;
      pendingCount: number;
      serverVersion: number;
    };

export type AtlasProgressSyncClientOptions = {
  baseUrl: string;
  fetch: typeof fetch;
  queue: AtlasProgressQueue;
  connectivity: AtlasProgressSyncConnectivity;
  applyProgress(progress: UserAtlasProgress): void | Promise<void>;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  sleep?: (milliseconds: number, signal?: AbortSignal) => Promise<void>;
};

function wait(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new Error("Operation aborted."));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      reject(signal?.reason ?? new Error("Operation aborted."));
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

function toHttpError(response: Response): Promise<AtlasProgressSyncClientError> {
  return response
    .json()
    .catch(() => undefined)
    .then((body: unknown) => {
      const parsed = atlasProgressSyncErrorSchema.safeParse(body);
      const declaredError: AtlasProgressSyncError | undefined = parsed.success
        ? parsed.data
        : undefined;
      const retryAfterHeader = Number(response.headers.get("Retry-After"));
      const retryAfterSeconds =
        Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
          ? retryAfterHeader
          : declaredError?.retryAfterSeconds;

      if (response.status === 401 || response.status === 403) {
        return new AtlasProgressSyncClientError(
          "unauthorized",
          response.status,
        );
      }
      if (response.status === 408) {
        return new AtlasProgressSyncClientError("timeout", response.status);
      }
      if (response.status === 429) {
        return new AtlasProgressSyncClientError(
          "rate_limited",
          response.status,
          retryAfterSeconds,
        );
      }
      if (response.status >= 500) {
        return new AtlasProgressSyncClientError("server", response.status);
      }
      return new AtlasProgressSyncClientError(
        "bad_request",
        response.status,
      );
    });
}

function isRetryable(error: AtlasProgressSyncClientError): boolean {
  return (
    error.kind === "offline" ||
    error.kind === "timeout" ||
    error.kind === "rate_limited" ||
    error.kind === "server"
  );
}

export function createAtlasProgressSyncClient({
  baseUrl,
  fetch: fetchImpl,
  queue,
  connectivity,
  applyProgress,
  timeoutMs = 10_000,
  retries = 2,
  retryDelayMs = 500,
  sleep = wait,
}: AtlasProgressSyncClientOptions) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) {
    throw new RangeError("timeoutMs must be a positive integer.");
  }
  if (!Number.isInteger(retries) || retries < 0) {
    throw new RangeError("retries must be a non-negative integer.");
  }
  if (!Number.isInteger(retryDelayMs) || retryDelayMs < 0) {
    throw new RangeError("retryDelayMs must be a non-negative integer.");
  }

  const root = baseUrl.replace(/\/+$/, "");
  let syncInFlight: Promise<AtlasProgressSyncResult> | undefined;
  let onError: ((error: unknown) => void) | undefined;

  function reportError(error: unknown) {
    onError?.(error);
  }

  async function fetchAttempt(
    path: string,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<Response> {
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const abort = () => controller.abort(signal?.reason);
    if (signal?.aborted) abort();
    else signal?.addEventListener("abort", abort, { once: true });

    try {
      return await fetchImpl(`${root}${path}`, {
        ...init,
        signal: controller.signal,
      });
    } catch (error) {
      if (signal?.aborted) {
        throw signal.reason ?? error;
      }
      if (timedOut) {
        throw new AtlasProgressSyncClientError("timeout", undefined, undefined, {
          cause: error,
        });
      }
      throw new AtlasProgressSyncClientError("offline", undefined, undefined, {
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }

  async function request<S extends typeof atlasProgressReadResponseSchema>(
    path: string,
    schema: S,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<ReturnType<S["parse"]>>;
  async function request<S extends typeof atlasProgressSyncResponseSchema>(
    path: string,
    schema: S,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<ReturnType<S["parse"]>>;
  async function request(
    path: string,
    schema:
      | typeof atlasProgressReadResponseSchema
      | typeof atlasProgressSyncResponseSchema,
    init: RequestInit,
    signal?: AbortSignal,
  ) {
    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) {
        throw signal.reason ?? new Error("Operation aborted.");
      }

      let response: Response;
      try {
        response = await fetchAttempt(path, init, signal);
      } catch (error) {
        if (!(error instanceof AtlasProgressSyncClientError)) throw error;
        if (!isRetryable(error) || attempt >= retries) throw error;
        await sleep(retryDelayMs * 2 ** attempt, signal);
        continue;
      }

      if (!response.ok) {
        const error = await toHttpError(response);
        if (!isRetryable(error) || attempt >= retries) throw error;
        const exponentialDelay = retryDelayMs * 2 ** attempt;
        const retryAfterMs = (error.retryAfterSeconds ?? 0) * 1000;
        await sleep(Math.max(exponentialDelay, retryAfterMs), signal);
        continue;
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch (error) {
        throw new AtlasProgressSyncClientError(
          "invalid_response",
          response.status,
          undefined,
          { cause: error },
        );
      }
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        throw new AtlasProgressSyncClientError(
          "invalid_response",
          response.status,
          undefined,
          { cause: parsed.error },
        );
      }
      return parsed.data;
    }
  }

  async function performSync(signal?: AbortSignal): Promise<AtlasProgressSyncResult> {
    if (!connectivity.isOnline()) {
      return { status: "offline", pendingCount: (await queue.pending()).length };
    }

    const snapshot = await request(
      "/api/atlas/progress",
      atlasProgressReadResponseSchema,
      { method: "GET" },
      signal,
    );
    await applyProgress(snapshot.progress);
    const events = await queue.pending();
    if (events.length === 0) {
      return {
        status: "synced",
        acknowledgedCount: 0,
        rejectedCount: 0,
        pendingCount: 0,
        serverVersion: snapshot.serverVersion,
      };
    }

    const batch = atlasProgressSyncBatchSchema.parse({
      baseVersion: snapshot.serverVersion,
      events,
    });
    const response = await request(
      "/api/atlas/progress/sync",
      atlasProgressSyncResponseSchema,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batch),
      },
      signal,
    );
    const sentIds = new Set(events.map((event) => event.eventId));
    const returnedIds = [
      ...response.acknowledgedEventIds,
      ...response.rejectedEvents.map((event) => event.eventId),
    ];
    if (returnedIds.some((eventId) => !sentIds.has(eventId))) {
      throw new AtlasProgressSyncClientError("invalid_response");
    }

    await queue.acknowledge(response.acknowledgedEventIds);
    await queue.markRejected(response.rejectedEvents);
    await applyProgress(response.progress);

    return {
      status: "synced",
      acknowledgedCount: response.acknowledgedEventIds.length,
      rejectedCount: response.rejectedEvents.length,
      pendingCount: (await queue.pending()).length,
      serverVersion: response.serverVersion,
    };
  }

  function sync(signal?: AbortSignal): Promise<AtlasProgressSyncResult> {
    if (syncInFlight !== undefined) return syncInFlight;
    const current = performSync(signal);
    syncInFlight = current.finally(() => {
      syncInFlight = undefined;
    });
    return syncInFlight;
  }

  return {
    async enqueue(payload: Parameters<AtlasProgressQueue["enqueue"]>[0]) {
      const event = await queue.enqueue(payload);
      if (connectivity.isOnline()) void sync().catch(reportError);
      return event;
    },

    sync,

    start(errorHandler: (error: unknown) => void): () => void {
      onError = errorHandler;
      const unsubscribe = connectivity.subscribe((online) => {
        if (online) void sync().catch(reportError);
      });
      if (connectivity.isOnline()) void sync().catch(reportError);
      return () => {
        unsubscribe();
        if (onError === errorHandler) onError = undefined;
      };
    },
  };
}
