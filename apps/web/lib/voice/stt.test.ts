import { STT_MAX_BYTES } from "@olympe/contracts";
import { AiUnavailableError } from "@inclusion-kit/ai";
import { describe, expect, it, vi } from "vitest";
import { handleTranscription } from "./stt";

function upload(audio: Blob | null, language?: string) {
  const form = new FormData();
  if (audio) form.append("audio", audio, "dictation.webm");
  if (language) form.append("language", language);
  return new Request("http://localhost/api/stt", { method: "POST", body: form });
}

const webm = (bytes = 10) => new Blob([new Uint8Array(bytes)], { type: "audio/webm;codecs=opus" });

describe("handleTranscription", () => {
  it("transcribes a valid upload with its language hint", async () => {
    const transcribe = vi.fn().mockResolvedValue({ text: "hello", segments: [{ start: 0, end: 1, text: "hello" }] });
    const response = await handleTranscription(upload(webm(), "mg"), transcribe);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ text: "hello", segments: [{ start: 0, end: 1, text: "hello" }] });
    expect(transcribe).toHaveBeenCalledWith(expect.objectContaining({ language: "mg" }));
  });

  it("returns an empty transcript as is", async () => {
    const response = await handleTranscription(upload(webm()), async () => ({ text: "", segments: [] }));
    expect(await response.json()).toEqual({ text: "" });
  });

  it("refuses audio over the size limit with 413 before transcribing", async () => {
    const transcribe = vi.fn();
    expect((await handleTranscription(upload(webm(STT_MAX_BYTES + 1)), transcribe)).status).toBe(413);
    const declared = new Request("http://localhost/api/stt", {
      method: "POST",
      headers: { "content-length": String(STT_MAX_BYTES * 2) },
      body: "x",
    });
    expect((await handleTranscription(declared, transcribe)).status).toBe(413);
    expect(transcribe).not.toHaveBeenCalled();
  });

  it.each([
    [upload(null), 400],
    [upload(new Blob(["x"], { type: "text/plain" })), 415],
    [upload(webm(), "de"), 400],
  ])("refuses a bad upload %#", async (request, status) => {
    expect((await handleTranscription(request, vi.fn())).status).toBe(status);
  });

  it("answers 503 when no key is configured and 502 when every key failed", async () => {
    const fail = (reasons: string[]) => async () => {
      throw new AiUnavailableError(reasons);
    };
    expect((await handleTranscription(upload(webm()), fail(["no_provider_configured"]))).status).toBe(503);
    expect((await handleTranscription(upload(webm()), fail(["groq:rate_limit"]))).status).toBe(502);
  });
});
