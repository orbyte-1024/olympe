import type { z } from "zod";
import {
  assistantResponseSchema,
  composeResponseSchema,
  faqResponseSchema,
  meResponseSchema,
  readingPreferencesSchema,
  telemetryResponseSchema,
  transcriptionResponseSchema,
  type ApiLocale,
  type AssistantRequest,
  type ComposeRequest,
  type ReadingPreferences,
  type TelemetryEvent,
} from "./api";

export type ApiErrorKind =
  | "offline"
  | "timeout"
  | "rate_limited"
  | "unauthorized"
  | "server"
  | "bad_request"
  | "invalid_response";

/** Every failure of the client, with a kind the UI can turn into a message. */
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
  ) {
    super(`api_${kind}`);
    this.name = "ApiError";
  }
}

export type ApiClientOptions = {
  baseUrl: string;
  fetch?: typeof fetch;
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Extra attempts after an offline, timeout or 5xx failure. */
  retries?: number;
  retryDelayMs?: number;
};

type CallOptions = { signal?: AbortSignal };

const RETRYABLE: ApiErrorKind[] = ["offline", "timeout", "server"];

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

/** Typed client of the web API: same Zod contracts on web and mobile. */
export function createApiClient({
  baseUrl,
  fetch: fetchImpl = (...args) => globalThis.fetch(...args),
  timeoutMs = 10_000,
  retries = 2,
  retryDelayMs = 500,
}: ApiClientOptions) {
  const root = baseUrl.replace(/\/+$/, "");

  async function attempt<S extends z.ZodType>(path: string, schema: S, init: RequestInit, signal?: AbortSignal) {
    const timeout = AbortSignal.timeout(timeoutMs);
    let response: Response;
    try {
      response = await fetchImpl(`${root}${path}`, {
        ...init,
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch {
      signal?.throwIfAborted();
      throw new ApiError(timeout.aborted ? "timeout" : "offline");
    }
    if (response.status === 429) throw new ApiError("rate_limited", 429);
    if (response.status === 401) throw new ApiError("unauthorized", 401);
    if (response.status >= 500) throw new ApiError("server", response.status);
    if (!response.ok) throw new ApiError("bad_request", response.status);
    const parsed = schema.safeParse(await response.json().catch(() => undefined));
    if (!parsed.success) throw new ApiError("invalid_response", response.status);
    return parsed.data as z.infer<S>;
  }

  async function request<S extends z.ZodType>(path: string, schema: S, init: RequestInit, { signal }: CallOptions = {}) {
    for (let index = 0; ; index += 1) {
      try {
        return await attempt(path, schema, init, signal);
      } catch (error) {
        const retryable = error instanceof ApiError && RETRYABLE.includes(error.kind);
        if (!retryable || index >= retries) throw error;
        await wait(retryDelayMs * 2 ** index, signal);
      }
    }
  }

  const send = (method: "POST" | "PUT", body: unknown): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  return {
    assistant: (body: AssistantRequest, options?: CallOptions) =>
      request("/api/assistant", assistantResponseSchema, send("POST", body), options),
    /** Turns a few key words into one sentence (sentence builder). */
    compose: (body: ComposeRequest, options?: CallOptions) =>
      request("/api/compose", composeResponseSchema, send("POST", body), options),
    faq: (locale: ApiLocale, options?: CallOptions) =>
      request(`/api/faq?locale=${locale}`, faqResponseSchema, { method: "GET" }, options),
    telemetry: (events: TelemetryEvent[], options?: CallOptions) =>
      request("/api/telemetry", telemetryResponseSchema, send("POST", { events }), options),
    /** `form` carries the `audio` file and an optional `language` (fr, mg, en). */
    transcribe: (form: FormData, options?: CallOptions) =>
      request("/api/stt", transcriptionResponseSchema, { method: "POST", body: form }, options),
    /** Signed-in user and saved reading settings; throws `unauthorized` without a session. */
    me: (options?: CallOptions) => request("/api/me", meResponseSchema, { method: "GET" }, options),
    savePreferences: (preferences: ReadingPreferences, options?: CallOptions) =>
      request("/api/me/preferences", readingPreferencesSchema, send("PUT", preferences), options),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
