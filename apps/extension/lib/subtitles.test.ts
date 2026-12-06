// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSubtitleSession, type SubtitleDeps } from "./subtitles";
import type { TranscribeResult } from "./transcribe";

type Media = { paused: boolean; ended: boolean; seeking: boolean; currentTime: number };
type FakeTrack = { kind: "audio" | "video"; stop: ReturnType<typeof vi.fn> };

// A real <video> element whose playback state the test drives; happy-dom does not decode media.
function fakeTrack(kind: FakeTrack["kind"] = "audio"): FakeTrack {
  return { kind, stop: vi.fn() };
}

function fakeVideo(tracks: FakeTrack[] = [fakeTrack()]) {
  const video = document.createElement("video");
  const media: Media = { paused: true, ended: false, seeking: false, currentTime: 0 };
  for (const key of Object.keys(media) as (keyof Media)[]) {
    Object.defineProperty(video, key, { configurable: true, get: () => media[key], set: (value) => ((media as Record<string, unknown>)[key] = value) });
  }
  Object.assign(video, { captureStream: () => ({ getAudioTracks: () => tracks.filter((track) => track.kind === "audio"), getTracks: () => tracks }) });
  const fire = (type: string) => video.dispatchEvent(new Event(type));
  return {
    video,
    media,
    tracks,
    play() {
      media.paused = false;
      fire("playing");
    },
    pause() {
      media.paused = true;
      fire("pause");
    },
    seek(to: number) {
      media.seeking = true;
      media.currentTime = to;
      fire("seeking");
      media.seeking = false;
      fire("seeked");
    },
    advance(seconds: number) {
      media.currentTime += seconds;
      fire("timeupdate");
      vi.advanceTimersByTime(seconds * 1000);
    },
    fire,
  };
}

function harness(options: { tracks?: FakeTrack[]; loudness?: number } = {}) {
  const player = fakeVideo(options.tracks);
  const recorders: { state: string; stop(): void }[] = [];
  const pending: { audio: Blob; signal: AbortSignal; answer: (result: TranscribeResult) => Promise<void> }[] = [];
  const makeRecorder: SubtitleDeps["makeRecorder"] = () => {
    const recorder = {
      state: "inactive" as RecordingState,
      mimeType: "audio/webm;codecs=opus",
      ondataavailable: null as MediaRecorder["ondataavailable"],
      onstop: null as MediaRecorder["onstop"],
      start() {
        recorder.state = "recording";
      },
      stop() {
        recorder.state = "inactive";
        recorder.ondataavailable?.call(recorder as never, { data: new Blob(["opus"]) } as BlobEvent);
        recorder.onstop?.call(recorder as never, new Event("stop"));
      },
    };
    recorders.push(recorder);
    return recorder;
  };
  const transcribe = (audio: Blob, signal: AbortSignal) =>
    new Promise<TranscribeResult>((resolve) => {
      pending.push({ audio, signal, answer: async (result) => (resolve(result), await Promise.resolve()) });
    });
  const level = { connect: vi.fn(), sample: () => options.loudness ?? 0.2, running: () => true, close: vi.fn() };
  const session = createSubtitleSession({ video: player.video, transcribe, chunkMs: 8000, makeRecorder, makeLevel: () => level });
  return { ...player, session, recorders, pending, level };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("MediaRecorder", { isTypeSupported: () => true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("subtitle session", () => {
  it("stops every captured track after the recorder, only once", () => {
    const tracks = [fakeTrack("audio"), fakeTrack("audio"), fakeTrack("video")];
    const h = harness({ tracks });
    h.play();
    for (const track of tracks) track.stop.mockImplementation(() => expect(h.recorders[0]!.state).toBe("inactive"));

    h.session.stop();
    expect(h.recorders[0]!.state).toBe("inactive");
    for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();

    h.session.stop();
    for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
  });

  it("stops every captured track when a session error occurs", () => {
    const tracks = [fakeTrack("audio"), fakeTrack("video")];
    const h = harness({ tracks });
    h.play();
    for (const track of tracks) track.stop.mockImplementation(() => expect(h.recorders[0]!.state).toBe("inactive"));

    h.session.fail("blocked");

    expect(h.session.state).toEqual({ status: "error", error: "blocked" });
    expect(h.recorders[0]!.state).toBe("inactive");
    for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
  });

  it("records while the video plays and shows each chunk's text right after it arrives", async () => {
    const h = harness();
    expect(h.session.state).toEqual({ status: "loading" });
    expect(h.recorders).toHaveLength(0); // nothing is recorded before playback
    h.play();
    h.advance(8);
    expect(h.pending).toHaveLength(1);
    expect(h.pending[0]!.audio.type).toBe("audio/webm;codecs=opus");
    expect(h.recorders).toHaveLength(2); // the next chunk started straight away

    h.advance(1.5); // transcription takes a moment
    await h.pending[0]!.answer({ text: "Hello everyone. Welcome to the course." });
    expect(h.session.state).toEqual({ status: "active" });
    expect(h.session.textAt(9.6)).toBe("Hello everyone.");
    expect(h.session.textAt(16)).toBe("Welcome to the course.");
  });

  it("uses provider segment times relative to the chunk start", async () => {
    const h = harness();
    h.play();
    h.advance(8);
    h.advance(1);
    await h.pending[0]!.answer({ text: "Hello.", segments: [{ start: 1.5, end: 4, text: "Hello." }] });
    expect(h.session.textAt(9.4)).toBe("");
    expect(h.session.textAt(10.6)).toBe("Hello.");
    expect(h.session.textAt(13.1)).toBe("");
  });

  it("sends what was said before a pause, and records nothing while paused", () => {
    const h = harness();
    h.play();
    h.advance(3);
    h.pause();
    expect(h.pending).toHaveLength(1);
    vi.advanceTimersByTime(20_000);
    expect(h.recorders).toHaveLength(1);
  });

  it("places text in sync after a seek and does not pay twice for a rewatched moment", async () => {
    const h = harness();
    h.play();
    h.advance(8);
    h.advance(1);
    h.seek(0);
    expect(h.pending).toHaveLength(1); // the request from the old playback generation is canceled
    expect(h.pending[0]!.signal.aborted).toBe(true);
    await h.pending[0]!.answer({ text: "First words." });
    expect(h.session.textAt(4)).toBe("");
    expect(h.session.textAt(12)).toBe(""); // no delayed copy after the seek

    h.advance(8); // rewatching 0–8 s: already transcribed
    expect(h.pending).toHaveLength(2); // canceled audio was not cached, so replay can transcribe it
  });

  it("skips silent chunks instead of letting Whisper invent text", () => {
    const h = harness({ loudness: 0.001 });
    h.play();
    h.advance(8);
    expect(h.pending).toHaveLength(0);
  });

  it("keeps going after a passing failure and stops on a fatal one", async () => {
    const h = harness();
    h.play();
    h.advance(8);
    await h.pending[0]!.answer({ error: "offline" });
    expect(h.session.state).toEqual({ status: "loading", error: "offline" });
    h.advance(8);
    await h.pending[1]!.answer({ error: "unconfigured" });
    expect(h.session.state).toEqual({ status: "error", error: "unconfigured" });
    const recorded = h.recorders.length;
    h.advance(20);
    expect(h.recorders).toHaveLength(recorded);
    expect(h.level.close).toHaveBeenCalled();
  });

  it("forgets the old captions when the video changes source", async () => {
    const h = harness();
    h.play();
    h.advance(8);
    await h.pending[0]!.answer({ text: "Old video." });
    h.fire("loadstart");
    expect(h.session.textAt(8.5)).toBe("");
  });

  it("drops a transcription that arrives after the video changed source", async () => {
    const h = harness();
    h.play();
    h.advance(8);
    h.fire("loadstart");
    await h.pending[0]!.answer({ text: "From the previous video." });
    h.seek(4);
    expect(h.session.textAt(4)).toBe("");
    expect(h.session.state).toEqual({ status: "loading" });
  });

  it("aborts in-flight transcription when the user turns subtitles off", async () => {
    const h = harness();
    h.play();
    h.advance(8);
    h.session.stop();
    expect(h.pending[0]!.signal.aborted).toBe(true);
  });

  it("reports videos it cannot capture", () => {
    const silent = harness({ tracks: [] });
    silent.play();
    vi.advanceTimersByTime(3500);
    expect(silent.session.state).toEqual({ status: "error", error: "no_audio" });

    const protectedVideo = fakeVideo();
    Object.assign(protectedVideo.video, {
      captureStream: () => {
        throw new DOMException("Cannot capture from element with cross-origin data", "NotSupportedError");
      },
    });
    expect(createSubtitleSession({ video: protectedVideo.video, transcribe: vi.fn() }).state).toEqual({ status: "error", error: "blocked" });

    const old = fakeVideo();
    Object.assign(old.video, { captureStream: undefined });
    expect(createSubtitleSession({ video: old.video, transcribe: vi.fn() }).state).toEqual({ status: "error", error: "unsupported" });
  });

  it("stops cleanly when the user turns subtitles off", () => {
    const h = harness();
    h.play();
    h.advance(2);
    h.session.stop();
    expect(h.session.state).toEqual({ status: "off" });
    expect(h.pending).toHaveLength(0); // the unfinished chunk is dropped, not sent
    h.play();
    expect(h.recorders).toHaveLength(1);
  });
});
