import { AiUnavailableError, type Transcriber } from "@inclusion-kit/ai";
import { localeSchema, STT_AUDIO_TYPES, STT_MAX_BYTES } from "@olympe/contracts";

const json = (body: unknown, status: number) => Response.json(body, { status });
// Multipart boundaries and the language field add a little on top of the audio itself.
const MAX_BODY_BYTES = STT_MAX_BYTES + 64 * 1024;

/**
 * Validates a dictation upload and transcribes it. The audio only lives in this request's
 * memory: it is never written to disk or logged, and is dropped as soon as the call returns.
 */
export async function handleTranscription(request: Request, transcribe: Transcriber["transcribe"]): Promise<Response> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return json({ error: "audio_too_large" }, 413);

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return json({ error: "invalid_audio" }, 400);
  if (audio.size > STT_MAX_BYTES) return json({ error: "audio_too_large" }, 413);
  // Browsers add codec parameters, e.g. "audio/webm;codecs=opus".
  const type = audio.type.split(";")[0]!.trim().toLowerCase();
  if (!(STT_AUDIO_TYPES as readonly string[]).includes(type)) return json({ error: "unsupported_audio" }, 415);

  const rawLanguage = form?.get("language");
  const language = localeSchema.safeParse(rawLanguage ?? undefined);
  if (rawLanguage !== null && !language.success) return json({ error: "invalid_language" }, 400);

  try {
    const result = await transcribe({ audio, language: language.data, signal: request.signal });
    return json(result.segments.length ? result : { text: result.text }, 200);
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const unconfigured = error instanceof AiUnavailableError && error.reasons.includes("no_provider_configured");
    return json({ error: unconfigured ? "stt_unconfigured" : "stt_unavailable" }, unconfigured ? 503 : 502);
  }
}
