import { AiUnavailableError, SAFETY_RULES, type GenerateResult } from "@inclusion-kit/ai";
import { describe, expect, it, vi } from "vitest";
import type { Generate } from "../assistant/handle";
import { cleanSentence, handleCompose } from "./handle";

const answer = (text: string): Generate => vi.fn(async (): Promise<GenerateResult> => ({ text, toolCalls: [], provider: "fake", model: "m" }));

describe("handleCompose", () => {
  it("turns key words into one sentence", async () => {
    const generate = answer("Je voudrais acheter un yaourt.");
    const { status, body } = await handleCompose({ words: "vouloir acheter yaourt", locale: "fr" }, generate);
    expect(status).toBe(200);
    expect(body).toEqual({ sentence: "Je voudrais acheter un yaourt." });
    const [request] = vi.mocked(generate).mock.calls[0]!;
    expect(request.tools).toBeUndefined();
    expect(request.messages[1]!.content).toContain("Write one sentence in French");
    expect(request.messages[1]!.content).toContain("vouloir acheter yaourt");
  });

  it.each([
    ["", 400],
    ["   ", 400],
    ["a".repeat(301), 400],
  ])("refuses invalid words (%#)", async (words, status) => {
    const generate = answer("x");
    expect((await handleCompose({ words, locale: "fr" }, generate)).status).toBe(status);
    expect(generate).not.toHaveBeenCalled();
  });

  it("refuses unknown fields and locales", async () => {
    expect((await handleCompose({ words: "a", locale: "de" }, answer("x"))).status).toBe(400);
    expect((await handleCompose({ words: "a", locale: "fr", profile: {} }, answer("x"))).status).toBe(400);
  });

  it("reports when the AI is unavailable", async () => {
    const generate: Generate = vi.fn(async () => {
      throw new AiUnavailableError([]);
    });
    expect(await handleCompose({ words: "manger pain", locale: "fr" }, generate)).toEqual({ status: 503, body: { error: "ai_unavailable" } });
  });

  it("never returns an empty answer or one that leaks the instructions", async () => {
    expect((await handleCompose({ words: "a b", locale: "en" }, answer("  "))).status).toBe(502);
    expect((await handleCompose({ words: "a b", locale: "en" }, answer(SAFETY_RULES[0]!))).status).toBe(502);
  });
});

describe("cleanSentence", () => {
  it("keeps the first line without surrounding quotes", () => {
    expect(cleanSentence("« Je voudrais un yaourt. »\nOu : autre chose")).toBe("Je voudrais un yaourt.");
    expect(cleanSentence('"I want bread."')).toBe("I want bread.");
  });
});
