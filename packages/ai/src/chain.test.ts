import { describe, expect, it } from "vitest";
import { createAi, type AttemptLog } from "./chain";
import { AiUnavailableError } from "./types";

const request = { messages: [{ role: "user" as const, content: "secret prompt" }] };
const ok = (text: string) => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }));

type Route = (url: string, key: string, signal: AbortSignal) => Promise<Response>;

function setup(route: Route, providers = [
  { id: "groq", baseUrl: "https://groq.test", model: "g", keys: ["g1", "g2"] },
  { id: "gemini", baseUrl: "https://gemini.test", model: "m", keys: ["m1"] },
]) {
  const logs: AttemptLog[] = [];
  const calls: string[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const key = new Headers(init?.headers).get("Authorization")!.replace("Bearer ", "");
    calls.push(key);
    return route(String(input), key, init!.signal!);
  };
  const ai = createAi({ providers, fetch: fetchImpl, log: (entry) => logs.push(entry), timeoutMs: 30, maxAttemptsPerProvider: 2 });
  return { ai, logs, calls };
}

describe("createAi", () => {
  it("returns the first provider's answer", async () => {
    const { ai, calls } = setup(async () => ok("hello"));
    await expect(ai.generate(request)).resolves.toMatchObject({ text: "hello", provider: "groq" });
    expect(calls).toEqual(["g1"]);
  });

  it("falls back to the next provider when the first rate-limits", async () => {
    const { ai, calls } = setup(async (url) => (url.includes("groq") ? new Response("{}", { status: 429 }) : ok("from gemini")));
    await expect(ai.generate(request)).resolves.toMatchObject({ text: "from gemini", provider: "gemini" });
    expect(calls).toEqual(["g1", "g2", "m1"]);
  });

  it("does not reuse a rate-limited key on the next request", async () => {
    const { ai, calls } = setup(async (_url, key) => (key === "g1" ? new Response("{}", { status: 429 }) : ok("ok")));
    await ai.generate(request);
    await ai.generate(request);
    expect(calls).toEqual(["g1", "g2", "g2"]);
  });

  it("treats a hung provider as a timeout and falls back", async () => {
    const hang: Route = (_url, _key, signal) =>
      new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
    const { ai, logs } = setup(async (url, key, signal) => (url.includes("groq") ? hang(url, key, signal) : ok("late but fine")));
    await expect(ai.generate(request)).resolves.toMatchObject({ provider: "gemini" });
    expect(logs.filter((l) => l.reason === "timeout")).toHaveLength(2);
  });

  it("throws a typed, user-safe error when every provider fails", async () => {
    const { ai } = setup(async () => new Response("{}", { status: 503 }));
    const error = await ai.generate(request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AiUnavailableError);
    expect(error).toMatchObject({ code: "ai_unavailable", reasons: ["groq:server", "groq:server", "gemini:server"] });
  });

  it("reports a missing configuration", async () => {
    const { ai } = setup(async () => ok("unused"), []);
    await expect(ai.generate(request)).rejects.toMatchObject({ reasons: ["no_provider_configured"] });
  });

  it("stops on caller abort without trying other providers", async () => {
    const controller = new AbortController();
    const { ai, calls } = setup(async () => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    });
    await expect(ai.generate(request, { signal: controller.signal })).rejects.toThrow();
    expect(calls).toEqual(["g1"]);
  });

  it("logs provider, attempt, latency and reason, never the prompt or the key", async () => {
    const { ai, logs } = setup(async (url) => (url.includes("groq") ? new Response("{}", { status: 429 }) : ok("x")));
    await ai.generate(request);
    expect(logs[0]).toMatchObject({ event: "ai.attempt", provider: "groq", attempt: 1, outcome: "failure", reason: "rate_limit" });
    expect(JSON.stringify(logs)).not.toMatch(/secret prompt|g1|m1/);
  });
});
