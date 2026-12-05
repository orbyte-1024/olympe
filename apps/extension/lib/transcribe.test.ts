import { createApiClient } from "@olympe/contracts";
import { describe, expect, it, vi } from "vitest";
import { toBase64 } from "./subtitles";
import { parseTranscribeMessage, transcribeChunk } from "./transcribe";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const client = (fetchImpl: typeof fetch) => createApiClient({ baseUrl: "https://olympe.test", fetch: fetchImpl, retries: 0, timeoutMs: 1000 });

describe("transcription relay", () => {
  it("sends the chunk's exact bytes to /api/stt as an audio file, without a language", async () => {
    const bytes = new Uint8Array(70_000).map((_, index) => index % 251);
    const audio = await toBase64(new Blob([bytes], { type: "audio/webm;codecs=opus" }));
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ text: "Bonjour à tous." }));

    const result = await transcribeChunk({ type: "olympe:transcribe", audio, mime: "audio/webm;codecs=opus" }, client(fetchImpl));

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

  it.each([
    [() => Promise.reject(new TypeError("offline")), "offline"],
    [async () => json({}, 429), "rate_limited"],
    [async () => json({ error: "stt_unconfigured" }, 503), "unconfigured"],
    [async () => json({ error: "stt_unavailable" }, 502), "unavailable"],
    [async () => json({ error: "unsupported_audio" }, 415), "invalid"],
    [async () => json({ nope: true }), "unavailable"],
  ] as const)("turns API failures into subtitle errors (%#)", async (respond, error) => {
    const message = { type: "olympe:transcribe" as const, audio: btoa("abc"), mime: "audio/ogg;codecs=opus" };
    expect(await transcribeChunk(message, client(vi.fn<typeof fetch>(respond)))).toEqual({ error });
  });

  it("refuses malformed messages before any request", () => {
    expect(parseTranscribeMessage({ type: "olympe:transcribe", audio: "AA==", mime: "audio/webm" })).toBeDefined();
    expect(parseTranscribeMessage({ type: "olympe:transcribe", audio: "AA==", mime: "text/html" })).toBeUndefined();
    expect(parseTranscribeMessage({ type: "olympe:transcribe", audio: 42, mime: "audio/webm" })).toBeUndefined();
    expect(parseTranscribeMessage({ type: "olympe:transcribe", audio: "A".repeat(8_000_000), mime: "audio/webm" })).toBeUndefined();
    expect(parseTranscribeMessage(null)).toBeUndefined();
  });
});
