import { describe, expect, it, vi } from "vitest";
import { createTranscriber } from "./transcribe";
import { AiUnavailableError } from "./types";

const audio = new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" });
const ok = (text: string, segments?: unknown[]) => new Response(JSON.stringify({ text, segments }), { status: 200 });
const authOf = (call: unknown[]) => ((call[1] as RequestInit).headers as Record<string, string>).Authorization;

describe("createTranscriber", () => {
  it("rotates to the next GROQ key after a 429 and sends the language hint", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(ok(" Bonjour ", [{ start: 0.2, end: 1.1, text: "Bonjour" }]));
    const { transcribe } = createTranscriber({ keys: ["k1", "k2"], fetch });

    expect(await transcribe({ audio, language: "fr" })).toEqual({ text: "Bonjour", segments: [{ start: 0.2, end: 1.1, text: "Bonjour" }] });
    expect(fetch.mock.calls.map(authOf)).toEqual(["Bearer k1", "Bearer k2"]);
    const form = fetch.mock.calls[1]![1]!.body as FormData;
    expect(form.get("model")).toBe("whisper-large-v3-turbo");
    expect(form.get("language")).toBe("fr");
    expect(form.get("response_format")).toBe("verbose_json");
  });

  it("keeps a rate-limited key aside on the next request", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(new Response("", { status: 503 })).mockImplementation(async () => ok("x"));
    const { transcribe } = createTranscriber({ keys: ["k1", "k2"], fetch });
    await transcribe({ audio });
    await transcribe({ audio });
    expect(fetch.mock.calls.map(authOf)).toEqual(["Bearer k1", "Bearer k2", "Bearer k2"]);
  });

  it("returns empty text and no segments when Whisper hears nothing", async () => {
    const { transcribe } = createTranscriber({ keys: ["k1"], fetch: async () => ok("   ") });
    expect(await transcribe({ audio })).toEqual({ text: "", segments: [] });
  });

  it("does not burn other keys on a bad request", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response("", { status: 400 }));
    const { transcribe } = createTranscriber({ keys: ["k1", "k2"], fetch });
    await expect(transcribe({ audio })).rejects.toBeInstanceOf(AiUnavailableError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reports a missing configuration", async () => {
    const { transcribe, configured } = createTranscriber({ keys: [] });
    expect(configured).toBe(false);
    await expect(transcribe({ audio })).rejects.toMatchObject({ reasons: ["no_provider_configured"] });
  });
});
