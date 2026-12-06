// Background worker and popup only: the content script imports types from here, never values, so Zod stays out of pages.
import { ApiError, STT_AUDIO_TYPES, STT_MAX_BYTES, type ApiClient } from "@olympe/contracts";
import { LOCALES, type Locale } from "./i18n";

export const API_KEY = "olympe:api-url";
export const DEFAULT_API: string = import.meta.env.WXT_WEBAPP_URL || "http://localhost:3000";
/** Spoken language of the videos, chosen in the popup; absent means Whisper detects it on each chunk. */
export const VIDEO_LANGUAGE_KEY = "olympe:video-language";

export function parseVideoLanguage(raw: unknown): Locale | undefined {
  return LOCALES.includes(raw as Locale) ? (raw as Locale) : undefined;
}

/** Errors a chunk can end with; the first three stop the subtitles, the others only skip that chunk. */
export type TranscribeError = "permission" | "unconfigured" | "invalid" | "offline" | "rate_limited" | "unavailable";
export type TranscribeResult = { text: string; segments?: { start: number; end: number; text: string }[] } | { error: TranscribeError };

// Chrome passes runtime messages as JSON, so audio travels as base64.
export type TranscribeMessage = { type: "olympe:transcribe"; requestId: string; audio: string; mime: string };

export function apiOrigin(apiUrl: string): string | undefined {
  try {
    return new URL(apiUrl).origin;
  } catch {
    return undefined;
  }
}

/** Message from a content script, so untrusted: checked against the same limits as the API. */
export function parseTranscribeMessage(raw: unknown): TranscribeMessage | undefined {
  const message = raw as Partial<TranscribeMessage> | null;
  if (message?.type !== "olympe:transcribe" || typeof message.requestId !== "string" || typeof message.audio !== "string" || typeof message.mime !== "string") return undefined;
  const base = message.mime.split(";")[0]!.trim().toLowerCase();
  if (!(STT_AUDIO_TYPES as readonly string[]).includes(base) || message.audio.length > Math.ceil(STT_MAX_BYTES / 3) * 4) return undefined;
  return message as TranscribeMessage;
}

/** Sends one audio chunk to Olympe's /api/stt. Without `language`, Whisper detects it, which often fails on short Malagasy chunks. */
export async function transcribeChunk(
  { audio, mime }: TranscribeMessage,
  client: Pick<ApiClient, "transcribe">,
  signal?: AbortSignal,
  language?: Locale,
): Promise<TranscribeResult> {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(audio), (char) => char.charCodeAt(0));
  } catch {
    return { error: "invalid" };
  }
  const extension = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "mp4" : "webm";
  const form = new FormData();
  form.append("audio", new Blob([bytes as BlobPart], { type: mime }), `chunk.${extension}`);
  if (language) form.append("language", language);
  try {
    return await client.transcribe(form, { signal });
  } catch (error) {
    if (!(error instanceof ApiError)) return { error: "unavailable" };
    if (error.kind === "offline" || error.kind === "timeout") return { error: "offline" };
    if (error.kind === "rate_limited") return { error: "rate_limited" };
    // The route answers 503 only when no Whisper key is configured on the server.
    if (error.status === 503) return { error: "unconfigured" };
    if (error.kind === "bad_request") return { error: "invalid" };
    return { error: "unavailable" };
  }
}
