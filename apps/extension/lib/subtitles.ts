// Live subtitles for one video: its own sound is recorded in short chunks while it plays, each chunk is transcribed,
// and the text is placed on the video's timeline. Nothing is kept: a chunk is dropped once its request returns.
import { createCaptionTrack } from "./captions";
import type { TranscribeError, TranscribeResult } from "./transcribe";

export type SubtitleError = TranscribeError | "unsupported" | "blocked" | "no_audio" | "video_gone";
export type SubtitleStatus = "off" | "loading" | "active" | "error";
/** `error` with a live status is a skipped chunk; with status "error" the subtitles stopped. */
export type SubtitleState = { status: SubtitleStatus; error?: SubtitleError };

const FATAL: SubtitleError[] = ["permission", "unconfigured", "invalid", "unsupported", "blocked", "no_audio", "video_gone"];
// Long enough for Whisper to have context, short enough to keep the delay readable.
export const CHUNK_MS = 4000;
const MIN_CHUNK_SECONDS = 1;
// Below about -40 dBFS a chunk is treated as silence: Whisper tends to invent text for silence.
const SILENCE_RMS = 0.01;
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm"];

type CapturableVideo = HTMLVideoElement & { captureStream?: () => MediaStream };
type Recorder = Pick<MediaRecorder, "start" | "stop" | "state" | "mimeType" | "ondataavailable" | "onstop">;
type Chunk = { recorder: Recorder; start: number; gen: number; source: number; end?: number; discard?: boolean; peak: number; samples: number };
type Level = { connect(tracks: MediaStreamTrack[]): void; sample(): number; running(): boolean; close(): void };

export type SubtitleDeps = {
  video: HTMLVideoElement;
  transcribe: (audio: Blob, signal: AbortSignal) => Promise<TranscribeResult>;
  chunkMs?: number;
  makeRecorder?: (tracks: MediaStreamTrack[]) => Recorder;
  makeLevel?: () => Level | undefined;
};

/** Chunks travel to the background worker as base64: Chrome passes runtime messages as JSON. */
export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  // Spread in slices: one call with every byte overflows the argument limit.
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

export function recorderMimeType(): string | undefined {
  return typeof MediaRecorder === "undefined" ? undefined : MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function defaultRecorder(tracks: MediaStreamTrack[]): Recorder {
  return new MediaRecorder(new MediaStream(tracks), { mimeType: recorderMimeType(), audioBitsPerSecond: 32_000 });
}

/** Loudness meter for the silence check. Without a page gesture the context stays suspended: the check is then skipped. */
function defaultLevel(): Level | undefined {
  try {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    const samples = new Float32Array(analyser.fftSize);
    let source: MediaStreamAudioSourceNode | undefined;
    return {
      // Tracks change with the source (next video, an ad): each chunk measures its own.
      connect(tracks) {
        source?.disconnect();
        source = context.createMediaStreamSource(new MediaStream(tracks));
        source.connect(analyser);
      },
      sample() {
        analyser.getFloatTimeDomainData(samples);
        return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
      },
      running: () => context.state === "running",
      close: () => void context.close(),
    };
  } catch {
    return undefined;
  }
}

export function createSubtitleSession({
  video,
  transcribe,
  chunkMs = CHUNK_MS,
  makeRecorder = defaultRecorder,
  makeLevel = defaultLevel,
}: SubtitleDeps) {
  const track = createCaptionTrack();
  let state: SubtitleState = { status: "loading" };
  let stopped = false;
  let lastTime = video.currentTime;
  // Bumped on every seek or source change, so late answers know their timing no longer holds.
  let generation = 0;
  // Bumped when the video loads a new source: answers for the old one must not land on its timeline.
  let source = 0;
  let current: Chunk | undefined;
  let cutTimer: ReturnType<typeof setTimeout> | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let meterTimer: ReturnType<typeof setInterval> | undefined;
  let captured: MediaStream | undefined;
  let level: Level | undefined;
  const pending = new Set<AbortController>();

  function abortPending() {
    for (const controller of pending) controller.abort();
    pending.clear();
  }

  function fail(error: SubtitleError) {
    stop();
    state = { status: "error", error };
  }

  async function finish(parts: Blob[], mime: string, start: number, end: number, gen: number, from: number, silent: boolean) {
    if (end - start < MIN_CHUNK_SECONDS || silent || track.covered(start, end)) return;
    if (stopped || from !== source || gen !== generation) return;
    const controller = new AbortController();
    pending.add(controller);
    let result: TranscribeResult;
    try {
      result = await transcribe(new Blob(parts, { type: mime }), controller.signal);
    } catch {
      if (controller.signal.aborted) return;
      result = { error: "unavailable" };
    } finally {
      pending.delete(controller);
    }
    if (stopped || from !== source || gen !== generation) return;
    if ("error" in result) {
      if (FATAL.includes(result.error)) return fail(result.error);
      state = { ...state, error: result.error };
    } else {
      // Media seconds between the speech and now: the delay of the live display.
      track.add(result.text, start, end, Math.max(0, video.currentTime - start), result.segments);
      state = { status: "active" };
    }
  }

  function startChunk(attempt = 0) {
    clearTimeout(retryTimer);
    if (stopped || current || video.paused || video.ended || !captured) return;
    const tracks = captured.getAudioTracks();
    if (tracks.length === 0) {
      // Tracks appear once the media has data: wait up to three seconds.
      if (attempt >= 6) return fail("no_audio");
      retryTimer = setTimeout(() => startChunk(attempt + 1), 500);
      return;
    }
    let recorder: Recorder;
    try {
      recorder = makeRecorder(tracks);
      recorder.start();
    } catch {
      return fail("blocked");
    }
    try {
      level ??= makeLevel();
      level?.connect(tracks);
    } catch {
      level?.close();
      level = undefined; // no meter: this chunk is sent whatever its loudness
    }
    const parts: Blob[] = [];
    const chunk: Chunk = { recorder, start: video.currentTime, gen: generation, source, peak: 0, samples: 0 };
    current = chunk;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) parts.push(event.data);
    };
    // Single exit: a cut, or the recorder stopping on its own when the source's tracks end.
    recorder.onstop = () => {
      if (current === chunk) current = undefined;
      if (chunk.discard) return;
      const silent = chunk.samples > 0 && chunk.peak < SILENCE_RMS;
      void finish(parts, recorder.mimeType, chunk.start, chunk.end ?? lastTime, chunk.gen, chunk.source, silent);
      startChunk();
    };
    cutTimer = setTimeout(() => cut(video.currentTime), chunkMs);
  }

  /** Ends the current chunk at media time `end`; it is transcribed unless discarded. */
  function cut(end: number, discard = false) {
    clearTimeout(cutTimer);
    const chunk = current;
    if (!chunk) return;
    chunk.end = end;
    chunk.discard = discard;
    if (chunk.recorder.state !== "inactive") chunk.recorder.stop();
  }

  function sampleLevel() {
    if (!current || !level?.running()) return;
    current.samples += 1;
    current.peak = Math.max(current.peak, level.sample());
  }

  const handlers: Record<string, () => void> = {
    playing: () => startChunk(),
    pause: () => cut(video.currentTime),
    ended: () => cut(video.currentTime),
    timeupdate: () => {
      if (!video.seeking) lastTime = video.currentTime;
    },
    seeking: () => {
      generation += 1;
      abortPending();
      track.unsync();
      cut(lastTime);
    },
    seeked: () => {
      lastTime = video.currentTime;
      startChunk();
    },
    // A new source (next video in a playlist, an ad): the old captions no longer belong to it.
    loadstart: () => {
      generation += 1;
      source += 1;
      abortPending();
      track.clear();
      cut(lastTime, true);
      lastTime = 0;
    },
  };

  function stop() {
    if (stopped) return;
    stopped = true;
    abortPending();
    for (const [type, handler] of Object.entries(handlers)) video.removeEventListener(type, handler);
    clearTimeout(retryTimer);
    clearInterval(meterTimer);
    cut(lastTime, true);
    level?.close();
    const stream = captured;
    captured = undefined;
    for (const track of stream?.getTracks() ?? []) track.stop();
  }

  const capture = (video as CapturableVideo).captureStream;
  if (typeof capture !== "function" || !recorderMimeType()) {
    state = { status: "error", error: "unsupported" };
    stopped = true;
  } else {
    try {
      // Throws for cross-origin and DRM-protected media.
      captured = capture.call(video);
    } catch {
      state = { status: "error", error: "blocked" };
      stopped = true;
    }
  }
  if (!stopped && captured) {
    meterTimer = setInterval(sampleLevel, 100);
    for (const [type, handler] of Object.entries(handlers)) video.addEventListener(type, handler);
    startChunk();
  }

  return {
    get state() {
      return state;
    },
    textAt: (time: number) => track.textAt(time),
    fail,
    stop() {
      stop();
      state = { status: "off" };
    },
  };
}

export type SubtitleSession = ReturnType<typeof createSubtitleSession>;
