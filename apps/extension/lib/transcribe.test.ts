import { createApiClient } from "@olympe/contracts";
import { describe, expect, it, vi } from "vitest";
import { toBase64 } from "./subtitles";
import { parseTranscribeMessage, parseVideoLanguage, transcribeChunk } from "./transcribe";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const client = (fetchImpl: typeof fetch) => createApiClient({ baseUrl: "https://olympe.test", fetch: fetchImpl, retries: 0, timeoutMs: 1000 });

describe("transcription relay", () => {
  it("sends the chunk's exact bytes to /api/stt as an audio file, without a language", async () => {
    const bytes = new Uint8Array(70_000).map((_, index) => index % 251);
    const audio = await toBase64(new Blob([bytes], { type: "audio/webm;codecs=opus" }));
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ text: "Bonjour à tous." }));

    const result = await transcribeChunk({ type: "olympe:transcribe", requestId: "test", audio, mime: "audio/webm;codecs=opus" }, client(fetchImpl));

    expect(result).toEqual({ text: "Bonjour à tous." });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://olympe.test/api/stt");
    const form = init!.body as FormData;
    const file = form.get("audio") as File;
    expect(file.name).toBe("chunk.webm");
    expect(file.type).toBe("audio/webm;codecs=opus");
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(bytes);
    expect(form.has("language")).toBe(false);
  });

  it("sends the video language chosen in the popup so Whisper does not guess it", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ text: "Manao ahoana" }));
    const message = { type: "olympe:transcribe" as const, requestId: "mg", audio: btoa("abc"), mime: "audio/webm" };
    await transcribeChunk(message, client(fetchImpl), undefined, "mg");
    expect((fetchImpl.mock.calls[0]![1]!.body as FormData).get("language")).toBe("mg");
  });

  it("keeps only the languages /api/stt accepts as a video language", () => {
    expect(parseVideoLanguage("mg")).toBe("mg");
    expect(parseVideoLanguage("fr")).toBe("fr");
    expect(parseVideoLanguage("")).toBeUndefined();
    expect(parseVideoLanguage("de")).toBeUndefined();
    expect(parseVideoLanguage(42)).toBeUndefined();
  });

  it.each([
    [() => Promise.reject(new TypeError("offline")), "offline"],
    [async () => json({}, 429), "rate_limited"],
    [async () => json({ error: "stt_unconfigured" }, 503), "unconfigured"],
    [async () => json({ error: "stt_unavailable" }, 502), "unavailable"],
    [async () => json({ error: "unsupported_audio" }, 415), "invalid"],
    [async () => json({ nope: true }), "unavailable"],
  ] as const)("turns API failures into subtitle errors (%#)", async (respond, error) => {
    const message = { type: "olympe:transcribe" as const, requestId: "test", audio: btoa("abc"), mime: "audio/ogg;codecs=opus" };
    expect(await transcribeChunk(message, client(vi.fn<typeof fetch>(respond)))).toEqual({ error });
  });

  it("passes an abort signal through to the API request", async () => {
    const controller = new AbortController();
    let requestSignal: AbortSignal | undefined;
    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      requestSignal = init?.signal as AbortSignal;
      return json({ text: "A cue", segments: [{ start: 0.5, end: 1, text: "A cue" }] });
    });
    const message = { type: "olympe:transcribe" as const, requestId: "abort-test", audio: btoa("abc"), mime: "audio/webm" };
    const result = await transcribeChunk(message, client(fetchImpl), controller.signal);
    expect(requestSignal).toBeDefined();
    expect(requestSignal).not.toBe(controller.signal); // the API client also composes in its timeout signal
    controller.abort();
    expect(requestSignal!.aborted).toBe(true);
    expect(result).toEqual({ text: "A cue", segments: [{ start: 0.5, end: 1, text: "A cue" }] });
  });

  it("refuses malformed messages before any request", () => {
    expect(parseTranscribeMessage({ type: "olympe:transcribe", requestId: "id", audio: "AA==", mime: "audio/webm" })).toBeDefined();
    expect(parseTranscribeMessage({ type: "olympe:transcribe", requestId: "id", audio: "AA==", mime: "text/html" })).toBeUndefined();
    expect(parseTranscribeMessage({ type: "olympe:transcribe", requestId: "id", audio: 42, mime: "audio/webm" })).toBeUndefined();
    expect(parseTranscribeMessage({ type: "olympe:transcribe", requestId: "id", audio: "A".repeat(8_000_000), mime: "audio/webm" })).toBeUndefined();
    expect(parseTranscribeMessage(null)).toBeUndefined();
  });
});
