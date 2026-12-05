import { ApiError } from "@olympe/contracts";
import { describe, expect, it, vi } from "vitest";
import { dictationError, formatSeconds, insertTranscript, startRecording, transcribeAudio, undoInsertion } from "./dictation";

const denied = () => Object.assign(new Error("Permission denied"), { name: "NotAllowedError" });

class FakeRecorder extends EventTarget {
  static isTypeSupported = (type: string) => type === "audio/webm;codecs=opus";
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm;codecs=opus";
  constructor(readonly stream: MediaStream) {
    super();
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob(["voice"]) }));
    this.dispatchEvent(new Event("stop"));
  }
}

function fakeMicrophone() {
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  return { track, mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } };
}

describe("microphone permission", () => {
  it("maps a refused permission to actionable guidance", async () => {
    const mediaDevices = { getUserMedia: vi.fn().mockRejectedValue(denied()) };
    const failure = await startRecording({ mediaDevices, Recorder: FakeRecorder as unknown as typeof MediaRecorder }).catch((e) => e);
    expect(dictationError(failure)).toBe("denied");
  });

  it("tells a missing microphone apart from a refusal", () => {
    expect(dictationError(Object.assign(new Error(), { name: "NotFoundError" }))).toBe("no_microphone");
  });

  it("refuses to start without MediaRecorder", async () => {
    await expect(startRecording({ mediaDevices: fakeMicrophone().mediaDevices, Recorder: undefined })).rejects.toMatchObject({
      name: "Unsupported",
    });
  });
});

describe("recording", () => {
  it("returns the audio and releases the microphone on stop", async () => {
    const { track, mediaDevices } = fakeMicrophone();
    const recording = await startRecording({ mediaDevices, Recorder: FakeRecorder as unknown as typeof MediaRecorder });
    const audio = await recording.stop();
    expect(audio.type).toBe("audio/webm;codecs=opus");
    expect(audio.size).toBeGreaterThan(0);
    expect(track.stop).toHaveBeenCalled();
  });

  it("signals the duration limit", async () => {
    vi.useFakeTimers();
    const onLimit = vi.fn();
    const { mediaDevices } = fakeMicrophone();
    await startRecording({ mediaDevices, Recorder: FakeRecorder as unknown as typeof MediaRecorder, maxMs: 1000, onLimit });
    vi.advanceTimersByTime(1000);
    expect(onLimit).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

describe("transcribeAudio", () => {
  const audio = new Blob(["voice"], { type: "audio/webm" });

  it("sends the audio with the active locale", async () => {
    const send = vi.fn().mockResolvedValue({ text: " Salama " });
    expect(await transcribeAudio(audio, "mg", send)).toEqual({ text: "Salama" });
    const form = send.mock.calls[0]![0] as FormData;
    expect(form.get("language")).toBe("mg");
    expect((form.get("audio") as File).name).toBe("dictation.webm");
  });

  it("turns an empty transcript into an error instead of inserting nothing", async () => {
    expect(await transcribeAudio(audio, "fr", async () => ({ text: "  " }))).toEqual({ error: "empty" });
  });

  it.each([
    [new ApiError("offline"), "offline"],
    [new ApiError("bad_request", 413), "too_large"],
    [new ApiError("rate_limited", 429), "rate_limited"],
    [new ApiError("server", 502), "failed"],
  ])("maps %s", async (error, expected) => {
    expect(await transcribeAudio(audio, "en", () => Promise.reject(error))).toEqual({ error: expected });
  });
});

describe("insert and undo", () => {
  it("appends after typed text with one space", () => {
    expect(insertTranscript("", "hello")).toBe("hello");
    expect(insertTranscript("make the", "text bigger")).toBe("make the text bigger");
    expect(insertTranscript("read ", "this page")).toBe("read this page");
  });

  it("respects the field's maxLength", () => {
    expect(insertTranscript("abc", "defgh", 6)).toBe("abc de");
  });

  it("restores the previous value on undo", () => {
    const insertion = { before: "make the", after: insertTranscript("make the", "text bigger") };
    expect(undoInsertion(insertion.after, insertion)).toBe("make the");
  });

  it("does not undo over edits made after the insertion", () => {
    const insertion = { before: "", after: "hello" };
    expect(undoInsertion("hello world", insertion)).toBeNull();
    expect(undoInsertion("hello", null)).toBeNull();
  });

  it("formats the timer", () => {
    expect(formatSeconds(65)).toBe("1:05");
  });
});
