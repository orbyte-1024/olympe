import { describe, expect, it } from "vitest";
import { callProvider, classifyStatus, providersFromEnv } from "./providers";
import { AttemptError } from "./types";

const provider = { id: "groq", baseUrl: "https://example.test/v1", model: "m", keys: ["k"] };
const request = { messages: [{ role: "user" as const, content: "hi" }] };

function fakeFetch(status: number, body: unknown): typeof fetch {
  return async () => new Response(JSON.stringify(body), { status });
}

describe("providersFromEnv", () => {
  it("keeps configured providers in fallback order with model overrides", () => {
    const providers = providersFromEnv({ NVIDIA_API_KEYS: "n1", GROQ_API_KEYS: "g1,g2", GROQ_MODEL: "custom" });
    expect(providers.map((p) => p.id)).toEqual(["groq", "nvidia"]);
    expect(providers[0]).toMatchObject({ model: "custom", keys: ["g1", "g2"] });
  });
});

describe("classifyStatus", () => {
  it("maps HTTP statuses to fallback reasons", () => {
    expect([429, 503, 401, 400].map(classifyStatus)).toEqual(["rate_limit", "server", "auth", "bad_request"]);
  });
});

describe("callProvider", () => {
  it("returns text and parsed tool calls", async () => {
    const result = await callProvider(
      provider,
      "k",
      request,
      new AbortController().signal,
      fakeFetch(200, {
        choices: [{ message: { content: " ok ", tool_calls: [{ function: { name: "set_language", arguments: '{"locale":"mg"}' } }] } }],
      }),
    );
    expect(result).toEqual({ text: "ok", toolCalls: [{ name: "set_language", arguments: { locale: "mg" } }], provider: "groq", model: "m" });
  });

  it("sends the key as a bearer token", async () => {
    let auth = "";
    const spy: typeof fetch = async (_url, init) => {
      auth = new Headers(init?.headers).get("Authorization") ?? "";
      return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
    };
    await callProvider(provider, "secret", request, new AbortController().signal, spy);
    expect(auth).toBe("Bearer secret");
  });

  it("throws typed errors for HTTP failures, empty answers and network errors", async () => {
    const signal = new AbortController().signal;
    await expect(callProvider(provider, "k", request, signal, fakeFetch(429, {}))).rejects.toMatchObject({ reason: "rate_limit" });
    await expect(callProvider(provider, "k", request, signal, fakeFetch(200, { choices: [] }))).rejects.toMatchObject({ reason: "empty" });
    const offline: typeof fetch = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(callProvider(provider, "k", request, signal, offline)).rejects.toBeInstanceOf(AttemptError);
    await expect(callProvider(provider, "k", request, signal, offline)).rejects.toMatchObject({ reason: "network" });
  });
});
