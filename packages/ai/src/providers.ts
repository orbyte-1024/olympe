import { parseKeys } from "./key-pool";
import { AttemptError, type GenerateRequest, type GenerateResult } from "./types";

export type ProviderConfig = {
  id: string;
  baseUrl: string;
  model: string;
  keys: string[];
};

type Env = Record<string, string | undefined>;

// Fallback order. All four expose an OpenAI-compatible chat completions endpoint.
// Models are overridable per provider (<ID>_MODEL) since free-tier catalogues change often.
// Defaults checked on 2026-12-05: each answers a tool call; Gemini uses its -latest alias.
const DEFAULTS = [
  { id: "groq", env: "GROQ", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b" },
  {
    id: "gemini",
    env: "GEMINI",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-flash-lite-latest",
  },
  {
    id: "openrouter",
    env: "OPENROUTER",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "nvidia/nemotron-3.5-lightning:free",
  },
  { id: "nvidia", env: "NVIDIA", baseUrl: "https://integrate.api.nvidia.com/v1", model: "nvidia/nemotron-3.5-lightning-30b-a3b" },
] as const;

/** Providers with at least one key in <ID>_API_KEYS, in fallback order. */
export function providersFromEnv(env: Env): ProviderConfig[] {
  return DEFAULTS.map(({ id, env: prefix, baseUrl, model }) => ({
    id,
    baseUrl,
    model: env[`${prefix}_MODEL`]?.trim() || model,
    keys: parseKeys(env[`${prefix}_API_KEYS`]),
  })).filter((provider) => provider.keys.length > 0);
}

export function classifyStatus(status: number): AttemptError["reason"] {
  if (status === 429) return "rate_limit";
  if (status >= 500) return "server";
  if (status === 401 || status === 403) return "auth";
  return "bad_request";
}

type ChatResponse = {
  choices?: {
    message?: {
      content?: string | null;
      tool_calls?: { function?: { name?: string; arguments?: string } }[];
    };
  }[];
};

function parseArguments(raw: string | undefined): unknown {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return raw; // left as text: the caller's argument validation rejects it
  }
}

/** One attempt against one provider with one key. Throws AttemptError on any failure. */
export async function callProvider(
  provider: ProviderConfig,
  key: string,
  request: GenerateRequest,
  signal: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<GenerateResult> {
  let response: Response;
  try {
    response = await fetchImpl(`${provider.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: provider.model,
        messages: request.messages,
        max_tokens: request.maxTokens ?? 400,
        temperature: request.temperature ?? 0.3,
        ...(request.tools?.length
          ? {
              tools: request.tools.map((tool) => ({
                type: "function",
                function: { name: tool.name, description: tool.description, parameters: tool.parameters },
              })),
              tool_choice: "auto",
            }
          : {}),
      }),
      signal,
    });
  } catch {
    throw new AttemptError(signal.aborted ? "timeout" : "network");
  }

  if (!response.ok) throw new AttemptError(classifyStatus(response.status), response.status);

  let data: ChatResponse;
  try {
    data = (await response.json()) as ChatResponse;
  } catch {
    throw new AttemptError(signal.aborted ? "timeout" : "server", response.status);
  }

  const message = data.choices?.[0]?.message;
  const text = message?.content?.trim() ?? "";
  const toolCalls = (message?.tool_calls ?? []).flatMap((call) =>
    call.function?.name ? [{ name: call.function.name, arguments: parseArguments(call.function.arguments) }] : [],
  );
  if (!text && toolCalls.length === 0) throw new AttemptError("empty", response.status);

  return { text, toolCalls, provider: provider.id, model: provider.model };
}
