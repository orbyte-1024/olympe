export const VOICE_LOCALES = ["fr", "mg", "en"] as const;
export type VoiceLocale = (typeof VOICE_LOCALES)[number];

export type VoiceCue = {
  startMs: number;
  endMs: number;
  text: string;
};

export type VoiceTrack = {
  locale: VoiceLocale;
  audioPath: string;
  durationMs: number;
  sizeBytes: number;
  sha256: string;
  cues: VoiceCue[];
  transcript: string;
};

export type VoiceManifest = {
  version: 1;
  tracks: Record<VoiceLocale, VoiceTrack>;
};

export function isVoiceLocale(value: string): value is VoiceLocale {
  return (VOICE_LOCALES as readonly string[]).includes(value);
}
