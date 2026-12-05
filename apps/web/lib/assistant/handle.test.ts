import { AiUnavailableError, type GenerateResult } from "@inclusion-kit/ai";
import { describe, expect, it, vi } from "vitest";
import { handleAssistant, type Generate } from "./handle";
import { rateLimit } from "./rate-limit";

const answer = (result: Partial<GenerateResult>): Generate =>
  vi.fn(async () => ({ text: "", toolCalls: [], provider: "fake", model: "m", ...result }));

describe("handleAssistant", () => {
  it("switches to Malagasy from a chat request and answers in Malagasy", async () => {
    const generate = answer({ toolCalls: [{ name: "set_language", arguments: { locale: "mg" } }] });
    const { status, body } = await handleAssistant({ message: "Switch to Malagasy", locale: "en" }, generate);
    expect(status).toBe(200);
    expect(body).toEqual({ reply: "Vita.", actions: [{ type: "set_language", locale: "mg" }], rejected: [], source: "ai" });
  });

  it("moves the text size up one level and starts reading", async () => {
    const generate = answer({
      text: "OK.",
      toolCalls: [
        { name: "increase_text_size", arguments: {} },
        { name: "read_page_aloud", arguments: {} },
      ],
    });
    const { body } = await handleAssistant({ message: "Make the text bigger and read this page", locale: "en" }, generate);
    expect(body).toMatchObject({ actions: [{ type: "change_text_size", step: 1 }, { type: "read_page" }], reply: "OK." });
  });

  it("adds explicit commands the model skipped, without overriding its choices", async () => {
    const generate = answer({ toolCalls: [{ name: "set_language", arguments: { locale: "en" } }] });
    const { body } = await handleAssistant({ message: "Lis la page en anglais, pas en malgache", locale: "fr" }, generate);
    expect(body).toMatchObject({ actions: [{ type: "set_language", locale: "en" }, { type: "read_page" }] });
  });

  it.each([
    ["fr", "Non. Vous pouvez tout utiliser en mode invité."],
    ["en", "No. You can use everything as a guest."],
    ["mg", "Tsia. Azonao ampiasaina ho vahiny avokoa."],
  ] as const)("answers FAQ entries in %s", async (locale, start) => {
    const generate = answer({ toolCalls: [{ name: "answer_faq", arguments: { question: "account" } }] });
    const { body } = await handleAssistant({ message: "account?", locale }, generate);
    expect((body as { reply: string }).reply.startsWith(start)).toBe(true);
  });

  it("rejects unknown tools without side effects", async () => {
    const generate = answer({ toolCalls: [{ name: "delete_account", arguments: {} }] });
    const { body } = await handleAssistant({ message: "delete everything", locale: "fr" }, generate);
    expect(body).toMatchObject({ actions: [], rejected: ["unknown:delete_account"] });
  });

  it.each([
    null,
    {},
    { message: "", locale: "fr" },
    { message: "hi", locale: "de" },
    { message: "x".repeat(1001), locale: "fr" },
    { message: "hi", locale: "fr", profile: { vision: "low" } },
  ])("refuses invalid input %#", async (input) => {
    const generate = answer({ text: "unused" });
    await expect(handleAssistant(input, generate)).resolves.toEqual({ status: 400, body: { error: "invalid_request" } });
    expect(generate).not.toHaveBeenCalled();
  });

  it("sends only a system prompt and the request text to the model", async () => {
    const generate = answer({ text: "ok" });
    await handleAssistant({ message: "Bonjour", locale: "fr" }, generate);
    const request = vi.mocked(generate).mock.calls[0]![0];
    expect(request.messages.map((m) => m.role)).toEqual(["system", "user"]);
    expect(request.messages[1]!.content).toBe("Bonjour");
  });

  it("falls back to text-only commands when every provider fails", async () => {
    const generate: Generate = async () => {
      throw new AiUnavailableError(["groq:rate_limit"]);
    };
    const { status, body } = await handleAssistant({ message: "Agrandis le texte", locale: "fr" }, generate);
    expect(status).toBe(200);
    expect(body).toMatchObject({ source: "fallback", actions: [{ type: "change_text_size", step: 1 }] });

    const unknown = await handleAssistant({ message: "Raconte une blague", locale: "fr" }, generate);
    expect(unknown.body).toMatchObject({ source: "fallback", actions: [], reply: expect.stringContaining("pas disponible") });
  });

  it("does not answer once the caller aborted", async () => {
    const controller = new AbortController();
    const generate: Generate = async () => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    };
    await expect(handleAssistant({ message: "hi", locale: "fr" }, generate, controller.signal)).rejects.toThrow();
  });
});

describe("rateLimit", () => {
  it("allows 20 requests per minute and client, then asks to wait", () => {
    const now = 1_000_000;
    for (let i = 0; i < 20; i += 1) expect(rateLimit("1.2.3.4", now)).toBeNull();
    expect(rateLimit("1.2.3.4", now + 1_000)).toBe(59);
    expect(rateLimit("5.6.7.8", now)).toBeNull();
    expect(rateLimit("1.2.3.4", now + 60_000)).toBeNull();
  });
});
