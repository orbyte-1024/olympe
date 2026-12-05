import { ApiError } from "@olympe/contracts";
import { describe, expect, it, vi } from "vitest";
import { MAX_SELECTION, shortenLocally, simplifySelection } from "./simplify";

const text = "The committee (formed in 2019) approved the plan. It starts in May. Funding comes later. Reviews follow.";

describe("selection simplification", () => {
  it("sends only the selection and returns the AI answer", async () => {
    const assistant = vi.fn().mockResolvedValue({ reply: "The plan is approved.", actions: [], rejected: [], source: "ai" });
    const result = await simplifySelection(`  ${text}\n`, "en", { assistant });

    expect(result).toEqual({ text: "The plan is approved.", source: "ai", truncated: false });
    expect(assistant).toHaveBeenCalledWith({ message: `Simplify this text:\n${text}`, locale: "en" });
  });

  it("caps the passage to the API limit", async () => {
    const assistant = vi.fn().mockResolvedValue({ reply: "Short.", actions: [], rejected: [], source: "ai" });
    const result = await simplifySelection("a".repeat(2000), "fr", { assistant });
    expect(result.truncated).toBe(true);
    expect(assistant.mock.calls[0]![0].message.length).toBeLessThanOrEqual(1000);
    expect(MAX_SELECTION).toBeLessThan(1000);
  });

  it("falls back locally when offline or when the AI is unavailable", async () => {
    const offline = vi.fn().mockRejectedValue(new ApiError("offline"));
    const unavailable = vi.fn().mockResolvedValue({ reply: "Unavailable", actions: [], rejected: [], source: "fallback" });

    for (const assistant of [offline, unavailable]) {
      const result = await simplifySelection(text, "en", { assistant });
      expect(result.source).toBe("local");
      expect(result.text).toBe("The committee approved the plan.");
      expect(result.text.length).toBeLessThan(text.length);
    }
  });

  it("keeps at least one sentence", () => {
    expect(shortenLocally("One long sentence without a break")).toBe("One long sentence without a break");
  });
});
