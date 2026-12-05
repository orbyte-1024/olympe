import {
  AiUnavailableError,
  parseCommands,
  type GenerateOptions,
  type GenerateRequest,
  type GenerateResult,
} from "@inclusion-kit/ai";
import en from "../../content/site.en";
import fr from "../../content/site.fr";
import mg from "../../content/site.mg";
import type { Locale } from "../locale";
import { assistantRequestSchema, type AssistantResponse } from "@olympe/contracts";
import { ASSISTANT_TOOLS, FAQ_KEYS, interpretToolCalls } from "./tools";

export type Generate = (request: GenerateRequest, options?: GenerateOptions) => Promise<GenerateResult>;

const MESSAGES = { fr, en, mg } as const;
const LANGUAGE_NAMES: Record<Locale, string> = { fr: "French", en: "English", mg: "Malagasy" };

function systemPrompt(locale: Locale) {
  const faq = FAQ_KEYS.map((key) => `- ${key}: ${MESSAGES.en.faq.items[key].question}`).join("\n");
  return [
    "You are the accessibility companion of Olympe, an app that makes digital services readable for everyone.",
    `Reply in ${LANGUAGE_NAMES[locale]}, in at most three short, plain sentences.`,
    "Act on the interface with tools: set_language, increase_text_size, read_page_aloud, stop_reading. Call every tool the request needs, in one answer.",
    "To simplify a text the user pasted, call simplify_text.",
    `For questions about Olympe, call answer_faq with the matching entry:\n${faq}`,
    "Never ask for or mention health, disability or other personal data. If you cannot help, say so briefly.",
  ].join("\n");
}

type Outcome = { status: number; body: AssistantResponse | { error: string } };

/** Route logic, kept free of Next.js and of the env so it can be tested with a fake generate(). */
export async function handleAssistant(body: unknown, generate: Generate, signal?: AbortSignal): Promise<Outcome> {
  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) return { status: 400, body: { error: "invalid_request" } };
  const { message, locale } = parsed.data;

  try {
    const result = await generate(
      {
        messages: [
          { role: "system", content: systemPrompt(locale) },
          { role: "user", content: message },
        ],
        tools: ASSISTANT_TOOLS,
        maxTokens: 600,
      },
      { signal },
    );
    const { actions: chosen, simplified, faq, rejected } = interpretToolCalls(result.toolCalls);
    // Models often call one tool per answer: the parser adds the explicit commands they skipped.
    const actions = [...chosen, ...parseCommands(message).filter((c) => !chosen.some((a) => a.type === c.type))];
    // After a language switch, answer in the new language.
    const target = actions.findLast((action) => action.type === "set_language")?.locale ?? locale;
    const t = MESSAGES[target].assistant;
    const reply =
      simplified ??
      (faq ? MESSAGES[target].faq.items[faq].answer : undefined) ??
      (result.text || (actions.length > 0 ? t.done : t.notUnderstood));
    return { status: 200, body: { reply, actions, rejected, source: "ai" } };
  } catch (error) {
    signal?.throwIfAborted();
    if (!(error instanceof AiUnavailableError)) console.error(JSON.stringify({ event: "assistant.error", name: (error as Error)?.name }));
    // Text-only fallback: the deterministic parser still handles the basic commands.
    const actions = parseCommands(message);
    const target = actions.findLast((action) => action.type === "set_language")?.locale ?? locale;
    const t = MESSAGES[target].assistant;
    return {
      status: 200,
      body: { reply: actions.length > 0 ? t.fallbackDone : t.unavailable, actions, rejected: [], source: "fallback" },
    };
  }
}
