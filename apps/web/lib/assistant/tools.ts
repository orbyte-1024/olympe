import { z } from "zod";
import type { AiTool, AiToolCall } from "@inclusion-kit/ai";
import site from "../../content/site.fr";
import { LOCALES } from "../locale";
import type { AssistantAction } from "@olympe/contracts";

type FaqKeys = keyof typeof site.faq.items;
export const FAQ_KEYS = Object.keys(site.faq.items) as [FaqKeys, ...FaqKeys[]];
export type FaqKey = (typeof FAQ_KEYS)[number];

export type Interpreted = {
  actions: AssistantAction[];
  simplified?: string;
  faq?: FaqKey;
  rejected: string[];
};

// Each tool owns its schema: the JSON Schema sent to the model and the validation share it.
function tool<S extends z.ZodType>(description: string, schema: S, apply: (args: z.infer<S>, out: Interpreted) => void) {
  return {
    description,
    schema,
    run(raw: unknown, out: Interpreted) {
      const parsed = schema.safeParse(raw ?? {});
      if (parsed.success) apply(parsed.data, out);
      return parsed.success;
    },
  };
}

const empty = z.object({}).strict();

const TOOLS = {
  set_language: tool("Change the interface language.", z.object({ locale: z.enum(LOCALES) }).strict(), (args, out) =>
    out.actions.push({ type: "set_language", locale: args.locale }),
  ),
  increase_text_size: tool("Make the page text one size bigger.", empty, (_, out) =>
    out.actions.push({ type: "change_text_size", step: 1 }),
  ),
  read_page_aloud: tool("Read the current page aloud.", empty, (_, out) => out.actions.push({ type: "read_page" })),
  stop_reading: tool("Stop reading aloud.", empty, (_, out) => out.actions.push({ type: "stop_reading" })),
  simplify_text: tool(
    "Rewrite the text the user gave in short, plain sentences, in the user's language.",
    z.object({ simplified: z.string().trim().min(1).max(2000) }).strict(),
    (args, out) => {
      out.simplified = args.simplified;
    },
  ),
  answer_faq: tool(
    "Answer a question about Olympe by picking the matching FAQ entry.",
    z.object({ question: z.enum(FAQ_KEYS) }).strict(),
    (args, out) => {
      out.faq = args.question;
    },
  ),
};

export const ASSISTANT_TOOLS: AiTool[] = Object.entries(TOOLS).map(([name, { description, schema }]) => ({
  name,
  description,
  parameters: z.toJSONSchema(schema) as Record<string, unknown>,
}));

const safeName = (name: string) => name.replace(/[^\w-]/g, "").slice(0, 40) || "unnamed";

/** Validates every tool call before anything is dispatched; unknown or malformed calls are dropped. */
export function interpretToolCalls(calls: readonly AiToolCall[]): Interpreted {
  const out: Interpreted = { actions: [], rejected: [] };
  for (const call of calls) {
    if (!Object.hasOwn(TOOLS, call.name)) {
      out.rejected.push(`unknown:${safeName(call.name)}`);
      continue;
    }
    const name = call.name as keyof typeof TOOLS;
    if (!TOOLS[name].run(call.arguments, out)) out.rejected.push(`invalid:${name}`);
  }
  return out;
}
