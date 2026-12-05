import { ApiError, STT_MAX_SECONDS, type TranscriptionResponse } from "@olympe/contracts";

// Browser-agnostic dictation steps, kept apart from React so they run under unit tests.

export type DictationError = "denied" | "no_microphone" | "unsupported" | "empty" | "too_large" | "offline" | "rate_limited" | "failed";

export const MAX_RECORDING_MS = STT_MAX_SECONDS * 1000;

// Chrome/Firefox record webm or ogg Opus, Safari records mp4: all accepted by /api/stt.
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

export function dictationError(error: unknown): DictationError {
  if (error instanceof ApiError) {
    if (error.kind === "offline" || error.kind === "timeout") return "offline";
    if (error.kind === "rate_limited") return "rate_limited";
    return error.status === 413 ? "too_large" : "failed";
  }
  switch ((error as { name?: string } | null)?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
    case "NotReadableError":
      return "no_microphone";
    default:
      return "failed";
  }
}

export type Recording = {
  /** Stops and resolves with the recorded audio. */
  stop(): Promise<Blob>;
  /** Stops and throws the audio away. */
  cancel(): void;
};

type RecorderDeps = {
  mediaDevices?: Pick<MediaDevices, "getUserMedia">;
  Recorder?: typeof MediaRecorder;
  maxMs?: number;
  /** Called once the duration limit is reached; the caller then stops the recording. */
  onLimit?: () => void;
};

/** Opens the microphone and records until stopped. Throws a DOMException-like error when refused. */
export async function startRecording({
  mediaDevices = globalThis.navigator?.mediaDevices,
  Recorder = globalThis.MediaRecorder,
  maxMs = MAX_RECORDING_MS,
  onLimit,
}: RecorderDeps = {}): Promise<Recording> {
  if (!mediaDevices?.getUserMedia || !Recorder) throw Object.assign(new Error("unsupported"), { name: "Unsupported" });

  const stream = await mediaDevices.getUserMedia({ audio: true });
  const mimeType = MIME_TYPES.find((type) => Recorder.isTypeSupported?.(type));
  const recorder = new Recorder(stream, mimeType ? { mimeType } : undefined);
  let chunks: Blob[] = [];
  recorder.addEventListener("dataavailable", (event) => chunks.push(event.data));
  const timer = setTimeout(() => onLimit?.(), maxMs);

  const release = () => {
    clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
  };
  const stopped = new Promise<void>((resolve) => recorder.addEventListener("stop", () => resolve(), { once: true }));
  recorder.start();

  return {
    async stop() {
      if (recorder.state !== "inactive") recorder.stop();
      await stopped;
      release();
      const audio = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
      chunks = [];
      return audio;
    },
    cancel() {
      if (recorder.state !== "inactive") recorder.stop();
      release();
      chunks = [];
    },
  };
}

export type Transcribe = (form: FormData) => Promise<TranscriptionResponse>;

/** Sends the audio once and returns the text, or the reason the user has nothing to insert. */
export async function transcribeAudio(
  audio: Blob,
  language: string,
  send: Transcribe,
): Promise<{ text: string } | { error: DictationError }> {
  const form = new FormData();
  const extension = audio.type.includes("mp4") ? "mp4" : audio.type.includes("ogg") ? "ogg" : "webm";
  form.append("audio", audio, `dictation.${extension}`);
  form.append("language", language);
  try {
    const { text } = await send(form);
    return text.trim() ? { text: text.trim() } : { error: "empty" };
  } catch (error) {
    return { error: dictationError(error) };
  }
}

/** Appends dictated text after what was typed, separated by a space, within maxLength. */
export function insertTranscript(current: string, transcript: string, maxLength = Infinity) {
  const separator = current && !/\s$/.test(current) ? " " : "";
  return `${current}${separator}${transcript.trim()}`.slice(0, maxLength);
}

export type Insertion = { before: string; after: string };

/** The value to restore, or null once the user has edited the field since the insertion. */
export function undoInsertion(current: string, insertion: Insertion | null) {
  return insertion && current === insertion.after ? insertion.before : null;
}

export function formatSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
