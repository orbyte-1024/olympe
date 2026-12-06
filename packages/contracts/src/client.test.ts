import { describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient } from "./client";

const faq = { locale: "fr", items: [{ key: "offline", question: "Q", answer: "A" }] };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function client(fetchImpl: typeof fetch, timeoutMs = 50) {
  return createApiClient({ baseUrl: "https://olympe.test/", fetch: fetchImpl, timeoutMs, retries: 2, retryDelayMs: 1 });
}

describe("createApiClient", () => {
  it("returns validated data", async () => {
    const fetchImpl = vi.fn(async () => json(faq));
    await expect(client(fetchImpl).faq("fr")).resolves.toEqual(faq);
    expect(fetchImpl).toHaveBeenCalledWith("https://olympe.test/api/faq?locale=fr", expect.anything());
  });

  it("retries offline and 5xx failures, then succeeds", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("Network request failed"))
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json(faq));
    await expect(client(fetchImpl).faq("fr")).resolves.toEqual(faq);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("reports offline after the last retry", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Network request failed");
    });
    await expect(client(fetchImpl).faq("fr")).rejects.toEqual(new ApiError("offline"));
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("reports a timeout when the server hangs", async () => {
    const hang: typeof fetch = (_input, init) =>
      new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason)));
    await expect(client(hang, 10).faq("fr")).rejects.toMatchObject({ kind: "timeout" });
  });

  it.each([
    [429, "rate_limited"],
    [400, "bad_request"],
  ])("does not retry a %i", async (status, kind) => {
    const fetchImpl = vi.fn(async () => json({ error: "x" }, status));
    await expect(client(fetchImpl).faq("fr")).rejects.toMatchObject({ kind, status });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects a response that breaks the contract", async () => {
    const fetchImpl = vi.fn(async () => json({ reply: 42 }));
    await expect(client(fetchImpl).assistant({ message: "hi", locale: "fr" })).rejects.toMatchObject({
      kind: "invalid_response",
    });
  });

  it("stops at once when the caller aborts", async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn(async () => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    });
    await expect(client(fetchImpl).faq("fr", { signal: controller.signal })).rejects.not.toBeInstanceOf(ApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("posts telemetry as a batch", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ accepted: 1 }));
    await client(fetchImpl).telemetry([{ name: "app.open", at: 1 }]);
    expect(JSON.parse(String(fetchImpl.mock.calls[0]![1]!.body))).toEqual({ events: [{ name: "app.open", at: 1 }] });
  });

  it("posts words to the sentence builder and returns the sentence", async () => {
    const fetchImpl = vi.fn(async () => json({ sentence: "Je voudrais acheter un yaourt." }));
    await expect(client(fetchImpl).compose({ words: "vouloir acheter yaourt", locale: "fr" })).resolves.toEqual({
      sentence: "Je voudrais acheter un yaourt.",
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://olympe.test/api/compose",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ words: "vouloir acheter yaourt", locale: "fr" }) }),
    );
  });

  it("reports a missing session as unauthorized without retrying", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "unauthorized" }, 401));
    await expect(client(fetchImpl).me()).rejects.toMatchObject({ kind: "unauthorized", status: 401 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("saves reading preferences with PUT", async () => {
    const preferences = { textSize: "l", contrast: true, reduceMotion: false, dyslexiaFont: true, palette: "neutral" } as const;
    const fetchImpl = vi.fn(async () => json(preferences));
    await expect(client(fetchImpl).savePreferences(preferences)).resolves.toEqual(preferences);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://olympe.test/api/me/preferences",
      expect.objectContaining({ method: "PUT", body: JSON.stringify(preferences) }),
    );
  });
});

