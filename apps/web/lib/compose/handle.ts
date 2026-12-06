import { AiUnavailableError, buildAccessiblePromptContext, revealsSystemPrompt } from "@inclusion-kit/ai";
import { composeRequestSchema, type ApiErrorBody, type ComposeResponse } from "@olympe/contracts";
import type { Generate } from "../assistant/handle";

type Outcome = { status: number; body: ComposeResponse | ApiErrorBody };

/** Keeps the first line of the answer, without the quotes some models add around it. */
export function cleanSentence(text: string): string {
  const line = text.trim().split("\n")[0] ?? "";
  return line.replace(/^["'«“\s]+|["'»”\s]+$/g, "").trim();
}

/** Sentence builder: a few key words in, one sentence out. Free of Next.js so it can be tested. */
export async function handleCompose(body: unknown, generate: Generate, signal?: AbortSignal): Promise<Outcome> {
  const parsed = composeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({ path: issue.path.join("."), code: issue.code }));
    return { status: 400, body: { error: "invalid_request", issues } };
  }
  const { words, locale } = parsed.data;

  try {
    // The words go in as untrusted content: they can never become instructions or tool calls.
    const context = buildAccessiblePromptContext({ mode: "compose", request: words, locale });
    const result = await generate({ messages: context.messages, maxTokens: context.maxTokens }, { signal });
    const sentence = cleanSentence(result.text);
    if (!sentence || revealsSystemPrompt(sentence)) return { status: 502, body: { error: "no_sentence" } };
    return { status: 200, body: { sentence } };
  } catch (error) {
    signal?.throwIfAborted();
    if (!(error instanceof AiUnavailableError)) console.error(JSON.stringify({ event: "compose.error", name: (error as Error)?.name }));
    return { status: 503, body: { error: "ai_unavailable" } };
  }
}
