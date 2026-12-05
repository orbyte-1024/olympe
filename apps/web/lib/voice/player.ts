import { VOICE_LOCALES, isVoiceLocale, type VoiceCue, type VoiceLocale, type VoiceManifest, type VoiceTrack } from "./types";

export const MANIFEST_PATH = "/audio/manifest.json";

export const SPEECH_LANGUAGES: Record<VoiceLocale, string> = {
  fr: "fr-FR",
  mg: "mg-MG",
  en: "en-US",
};

export type AudioProbe =
  | { kind: "audio"; blob: Blob }
  | { kind: "speech"; reason: "missing" | "offline" | "empty" | "invalid" };

export type PlaybackTrack = VoiceTrack;

export function activeCueIndex(cues: readonly VoiceCue[], elapsedMs: number): number {
  if (cues.length === 0 || elapsedMs < 0) return -1;

  const current = cues.findIndex((cue) => elapsedMs >= cue.startMs && elapsedMs < cue.endMs);
  if (current >= 0) return current;

  const last = cues[cues.length - 1];
  return last && elapsedMs >= last.endMs ? cues.length - 1 : -1;
}

/**
 * Tries the pre-generated mp3 first. A 404, an empty body, an HTML error page, or a
 * network failure all resolve to the native speechSynthesis fallback.
 */
export async function probeAudioSource(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AudioProbe> {
  try {
    const response = await fetchImpl(url, { cache: "force-cache" });
    if (!response.ok) return { kind: "speech", reason: "missing" };

    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (contentType.includes("text/html")) return { kind: "speech", reason: "invalid" };

    const blob = await response.blob();
    if (blob.size === 0) return { kind: "speech", reason: "empty" };
    return { kind: "audio", blob };
  } catch {
    return { kind: "speech", reason: "offline" };
  }
}

export async function loadVoiceManifest(
  fetchImpl: typeof fetch = fetch,
  url = MANIFEST_PATH,
): Promise<VoiceManifest | null> {
  try {
    const response = await fetchImpl(url, { cache: "force-cache" });
    if (!response.ok) return null;
    return parseVoiceManifest(await response.json());
  } catch {
    return null;
  }
}

export function parseVoiceManifest(value: unknown): VoiceManifest | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { version?: unknown; tracks?: unknown };
  if (candidate.version !== 1 || !candidate.tracks || typeof candidate.tracks !== "object") return null;

  const tracks = candidate.tracks as Record<string, unknown>;
  for (const locale of VOICE_LOCALES) {
    if (!isVoiceTrack(tracks[locale], locale)) return null;
  }
  return candidate as VoiceManifest;
}

function isVoiceTrack(value: unknown, locale: VoiceLocale): value is VoiceTrack {
  if (!value || typeof value !== "object") return false;
  const track = value as Partial<VoiceTrack>;
  return (
    track.locale === locale &&
    typeof track.audioPath === "string" &&
    typeof track.durationMs === "number" &&
    typeof track.sizeBytes === "number" &&
    typeof track.sha256 === "string" &&
    typeof track.transcript === "string" &&
    Array.isArray(track.cues) &&
    track.cues.every(isVoiceCue)
  );
}

function isVoiceCue(value: unknown): value is VoiceCue {
  if (!value || typeof value !== "object") return false;
  const cue = value as Partial<VoiceCue>;
  return (
    typeof cue.startMs === "number" &&
    typeof cue.endMs === "number" &&
    typeof cue.text === "string" &&
    cue.startMs < cue.endMs
  );
}

export function trackForLocale(manifest: VoiceManifest | null, locale: string): VoiceTrack | null {
  if (!manifest) return null;
  const key = isVoiceLocale(locale) ? locale : "fr";
  return manifest.tracks[key];
}
