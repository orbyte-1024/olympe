import { describe, expect, it, vi } from "vitest";
import { ElevenLabsClient, ElevenLabsError, parseApiKeys } from "./elevenlabs-client";

function scriptedFetch(statuses: number[]) {
  const calls: { url: string; key: string | null; body: unknown }[] = [];
  let index = 0;

  const fetchImpl: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    calls.push({
      url: String(input),
      key: headers.get("xi-api-key"),
      body: typeof init?.body === "string" ? JSON.parse(init.body) : init?.body,
    });

    const status = statuses[index] ?? 500;
    index += 1;

    if (status >= 200 && status < 300) {
      return new Response(new Uint8Array([1, 2, 3]), { status });
    }
    return new Response(null, { status });
  };

  return { calls, fetchImpl };
}

function createClient(statuses: number[], keys = ["key-a", "key-b"]) {
  const { calls, fetchImpl } = scriptedFetch(statuses);
  const sleep = vi.fn<(ms: number) => Promise<void>>(() => Promise.resolve());
  const client = new ElevenLabsClient({
    apiKeys: keys,
    fetchImpl,
    sleep,
    now: () => 1_000,
    cooldownMs: 30_000,
    baseDelayMs: 150,
  });
  return { client, calls, sleep };
}

describe("parseApiKeys", () => {
  it("trims, drops empty values, and removes duplicates", () => {
    expect(parseApiKeys(" first, second, , first ")).toEqual(["first", "second"]);
  });
});

describe("ElevenLabsClient", () => {
  it("rotates to the next key after a 429 and uses a web-optimized mp3 format", async () => {
    const { client, calls, sleep } = createClient([429, 200]);

    const audio = await client.synthesize("Hello there");

    expect([...new Uint8Array(audio)]).toEqual([1, 2, 3]);
    expect(calls).toHaveLength(2);
    expect(calls.map((call) => call.key)).toEqual(["key-a", "key-b"]);
    expect(calls[0]?.url).toContain("output_format=mp3_44100_64");
    expect(calls[0]?.body).toMatchObject({
      text: "Hello there",
      model_id: "eleven_multilingual_v2",
    });
    expect(sleep).toHaveBeenCalledWith(150);
  });

  it("rotates through keys after 5xx responses with light exponential backoff", async () => {
    const { client, calls, sleep } = createClient([500, 503, 200], ["key-a", "key-b", "key-c"]);

    await client.synthesize("Hello again");

    expect(calls.map((call) => call.key)).toEqual(["key-a", "key-b", "key-c"]);
    expect(sleep.mock.calls.map(([delay]) => delay)).toEqual([150, 300]);
  });

  it("fails cleanly when every key is exhausted", async () => {
    const { client, calls } = createClient([500, 429]);

    await expect(client.synthesize("Hello")).rejects.toMatchObject({
      name: "ElevenLabsError",
      code: "exhausted",
      status: 429,
    });
    expect(calls).toHaveLength(2);
  });

  it("fails cleanly when no key is configured", async () => {
    const { client, calls } = createClient([200], []);

    await expect(client.synthesize("Hello")).rejects.toBeInstanceOf(ElevenLabsError);
    await expect(client.synthesize("Hello")).rejects.toMatchObject({ code: "no_keys" });
    expect(calls).toHaveLength(0);
  });

  it("skips keys that are still paused on a later request", async () => {
    const { client, calls } = createClient([429, 429]);

    await expect(client.synthesize("First")).rejects.toMatchObject({ code: "exhausted" });
    expect(calls).toHaveLength(2);

    await expect(client.synthesize("Second")).rejects.toMatchObject({ code: "all_keys_paused" });
    expect(calls).toHaveLength(2);
  });
});
