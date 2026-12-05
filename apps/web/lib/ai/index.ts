import { AiChain } from "./chain";
import { anthropicProvider, mockProvider, openAiCompatibleProvider } from "./providers";
import type { AiProvider } from "./types";

export type { AiMessage, AiProvider, AiRequest, AiResult } from "./types";
export { AiChain } from "./chain";

/**
 * Trois niveaux, dans cet ordre : Anthropic, puis une API compatible OpenAI, puis le stub local.
 * Les clés viennent de l'environnement (AI_ANTHROPIC_API_KEY, AI_OPENAI_API_KEY) : jamais du code.
 */
export function getAiChain(providers?: readonly AiProvider[]) {
  return new AiChain(providers ?? [anthropicProvider, openAiCompatibleProvider, mockProvider]);
}
