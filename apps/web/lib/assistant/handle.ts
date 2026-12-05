import {
  AiUnavailableError,
  buildAccessiblePromptContext,
  parseCommands,
  revealsSystemPrompt,
  type GenerateOptions,
  type GenerateRequest,
  type GenerateResult,
} from "@inclusion-kit/ai";
import en from "../../content/site.en";
import fr from "../../content/site.fr";
import mg from "../../content/site.mg";
import { assistantRequestSchema, type ApiErrorBody, type AssistantResponse } from "@olympe/contracts";
import { ASSISTANT_TOOLS, FAQ_KEYS, interpretToolCalls } from "./tools";

export type Generate = (request: GenerateRequest, options?: GenerateOptions) => Promise<GenerateResult>;

const MESSAGES = { fr, en, mg } as const;

// Trusted, app-specific lines added to the shared companion prompt (see @inclusion-kit/ai prompts).
function appInstructions(): string[] {
  const faq = FAQ_KEYS.map((key) => `${key}: ${MESSAGES.en.faq.items[key].question}`).join("; ");
  return [
    "Act on the interface with tools: set_language, increase_text_size, read_page_aloud, stop_reading. Call every tool the request needs, in one answer.",
    "To simplify a text the user pasted, call simplify_text.",
    `For questions about this app, call answer_faq with the matching entry (${faq}).`,
  ];
}

type Outcome = { status: number; body: AssistantResponse | ApiErrorBody };

/** Route logic, kept free of Next.js and of the env so it can be tested with a fake generate(). */
export async function handleAssistant(body: unknown, generate: Generate, signal?: AbortSignal): Promise<Outcome> {
  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({ path: issue.path.join("."), code: issue.code }));
    return { status: 400, body: { error: "invalid_request", issues } };
  }
  const { message, locale } = parsed.data;

  try {
    // The request body carries no profile by design, so the default (non-identifying) profile applies.
    const context = buildAccessiblePromptContext({
      mode: "companion",
      request: message,
      locale,
      tools: ASSISTANT_TOOLS,
      appInstructions: appInstructions(),
    });
    const result = await generate(
      {
        messages: context.messages,
        tools: context.tools,
        // simplify_text returns the rewritten text as a tool argument, so keep room for it.
        maxTokens: Math.max(context.maxTokens, 600),
      },
      { signal },
    );
    const { actions: chosen, simplified, faq, rejected } = interpretToolCalls(result.toolCalls);
    // Models often call one tool per answer: the parser adds the explicit commands they skipped.
    const actions = [...chosen, ...parseCommands(message).filter((c) => !chosen.some((a) => a.type === c.type))];
    // After a language switch, answer in the new language.
    const target = actions.findLast((action) => action.type === "set_language")?.locale ?? locale;
    const t = MESSAGES[target].assistant;
    const answer =
      simplified ??
      (faq ? MESSAGES[target].faq.items[faq].answer : undefined) ??
      (result.text || (actions.length > 0 ? t.done : t.notUnderstood));
    // An answer quoting the instructions means an injection got through: never show it.
    const reply = revealsSystemPrompt(answer) ? t.notUnderstood : answer;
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
