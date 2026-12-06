import { KeyPool, parseKeys } from "./key-pool";
import { classifyStatus } from "./providers";
import { AiUnavailableError, type FailureReason } from "./types";

export type TranscriberOptions = {
  keys: readonly string[];
  model?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
  now?: () => number;
};

export type TranscribeRequest = {
  audio: Blob;
  /** ISO-639-1 hint (fr, mg, en); Whisper detects the language when it is missing. */
  language?: string;
  signal?: AbortSignal;
};
export type TranscriptionSegment = { start: number; end: number; text: string };
export type TranscriptionResult = { text: string; segments: TranscriptionSegment[] };

// A key sits out after a quota or server failure; a bad request is the audio's fault, not the key's.
const COOLDOWN_MS: Partial<Record<FailureReason, number>> = { rate_limit: 60_000, auth: 10 * 60_000, server: 15_000, network: 15_000 };

/**
 * Whisper speech-to-text over Groq's OpenAI-compatible endpoint, rotating GROQ_API_KEYS.
 * Audio is streamed to the provider; Olympe does not persist the upload or transcript.
 */
export function createTranscriber({
  keys,
  model = "whisper-large-v3-turbo",
  baseUrl = "https://api.groq.com/openai/v1",
  timeoutMs = 30_000,
  fetch: fetchImpl = fetch,
  now = Date.now,
}: TranscriberOptions) {
  const pool = new KeyPool(keys, now);

  async function transcribe({ audio, language, signal }: TranscribeRequest): Promise<TranscriptionResult> {
    const reasons: string[] = [];
    for (let attempt = 0; attempt < pool.size; attempt += 1) {
      signal?.throwIfAborted();
      const key = pool.next();
      if (!key) break;

      const form = new FormData();
      form.append("file", audio, audio instanceof File ? audio.name : "audio.webm");
      form.append("model", model);
      form.append("response_format", "verbose_json");
      form.append("temperature", "0");
      if (language) form.append("language", language);

      let reason: FailureReason;
      try {
        const attemptSignal = AbortSignal.any([AbortSignal.timeout(timeoutMs), ...(signal ? [signal] : [])]);
        const response = await fetchImpl(`${baseUrl}/audio/transcriptions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${key}` },
          body: form,
          signal: attemptSignal,
        });
        if (response.ok) {
          pool.succeed(key);
          const body = (await response.json().catch(() => null)) as { text?: unknown; segments?: unknown } | null;
          const text = typeof body?.text === "string" ? body.text.trim() : "";
          const segments = Array.isArray(body?.segments)
            ? body.segments.flatMap((raw): TranscriptionSegment[] => {
                if (!raw || typeof raw !== "object") return [];
                const segment = raw as Record<string, unknown>;
                return typeof segment.start === "number" && typeof segment.end === "number" && typeof segment.text === "string"
                  ? [{ start: segment.start, end: segment.end, text: segment.text }]
                  : [];
              })
            : [];
          return { text, segments };
        }
        reason = classifyStatus(response.status);
      } catch {
        signal?.throwIfAborted();
        reason = "network";
      }
      reasons.push(`groq:${reason}`);
      const cooldown = COOLDOWN_MS[reason];
      if (!cooldown) break;
      pool.fail(key, cooldown);
    }
    throw new AiUnavailableError(reasons.length > 0 ? reasons : [pool.size ? "groq:cooling_down" : "no_provider_configured"]);
  }

  return { transcribe, configured: pool.size > 0 };
}

export type Transcriber = ReturnType<typeof createTranscriber>;

/** Transcriber on GROQ_API_KEYS; GROQ_STT_MODEL switches to e.g. whisper-large-v3. */
export function createTranscriberFromEnv(env: Record<string, string | undefined> = process.env) {
  return createTranscriber({ keys: parseKeys(env.GROQ_API_KEYS), model: env.GROQ_STT_MODEL?.trim() || undefined });
}
