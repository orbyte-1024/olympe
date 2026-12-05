import { describe, expect, it } from "vitest";
import { ASSISTANT_TOOLS, interpretToolCalls } from "./tools";

describe("ASSISTANT_TOOLS", () => {
  it("describes every tool with a JSON Schema", () => {
    expect(ASSISTANT_TOOLS.map((tool) => tool.name)).toEqual([
      "set_language",
      "increase_text_size",
      "read_page_aloud",
      "stop_reading",
      "simplify_text",
      "answer_faq",
    ]);
    expect(ASSISTANT_TOOLS[0]?.parameters).toMatchObject({ type: "object", required: ["locale"] });
  });
});

describe("interpretToolCalls", () => {
  it("turns valid calls into client actions and texts", () => {
    expect(
      interpretToolCalls([
        { name: "set_language", arguments: { locale: "mg" } },
        { name: "increase_text_size", arguments: {} },
        { name: "read_page_aloud", arguments: undefined },
        { name: "answer_faq", arguments: { question: "offline" } },
        { name: "simplify_text", arguments: { simplified: "Une phrase simple." } },
      ]),
    ).toEqual({
      actions: [{ type: "set_language", locale: "mg" }, { type: "change_text_size", step: 1 }, { type: "read_page" }],
      faq: "offline",
      simplified: "Une phrase simple.",
      rejected: [],
    });
  });

  it("rejects unknown tools and invalid arguments without producing actions", () => {
    expect(
      interpretToolCalls([
        { name: "delete_account", arguments: {} },
        { name: "set_language", arguments: { locale: "de" } },
        { name: "set_language", arguments: '{"locale":' },
        { name: "increase_text_size", arguments: { by: 5 } },
        { name: "answer_faq", arguments: { question: "__proto__" } },
        { name: "<script>", arguments: {} },
      ]),
    ).toEqual({
      actions: [],
      rejected: [
        "unknown:delete_account",
        "invalid:set_language",
        "invalid:set_language",
        "invalid:increase_text_size",
        "invalid:answer_faq",
        "unknown:script",
      ],
    });
  });
});
