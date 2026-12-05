import type { AiProvider, AiRequest, AiResult } from "./types";

/** Stub toujours disponible : la chaîne reste utilisable sans aucune clé (démo, tests). */
export const mockProvider: AiProvider = {
  id: "mock",
  model: "stub-local",
  available: () => true,
  async complete(request: AiRequest): Promise<AiResult> {
    const lastUser = [...request.messages].reverse().find((message) => message.role === "user");
    const excerpt = (lastUser?.content ?? "").slice(0, 120);
    return {
      provider: "mock",
      model: "stub-local",
      text: `Mode démonstration, aucun fournisseur configuré. Demande reçue : « ${excerpt} »`,
    };
  },
};

/** API compatible OpenAI (OpenAI, Groq, Mistral, un proxy maison...). */
export const openAiCompatibleProvider: AiProvider = {
  id: "openai-compatible",
  model: process.env.AI_OPENAI_MODEL ?? "gpt-4o-mini",
  available: () => Boolean(process.env.AI_OPENAI_API_KEY),
  async complete(request, signal) {
    const base = (process.env.AI_OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_OPENAI_API_KEY ?? ""}`,
      },
      body: JSON.stringify({
        model: process.env.AI_OPENAI_MODEL ?? "gpt-4o-mini",
        messages: request.messages,
        max_tokens: request.maxTokens ?? 300,
        temperature: request.temperature ?? 0.4,
      }),
      signal: signal ?? AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`openai-compatible: ${response.status}`);
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("openai-compatible: réponse vide");
    return { text, provider: "openai-compatible", model: process.env.AI_OPENAI_MODEL ?? "gpt-4o-mini" };
  },
};

/** Anthropic Messages API. */
export const anthropicProvider: AiProvider = {
  id: "anthropic",
  model: process.env.AI_ANTHROPIC_MODEL ?? "claude-3-5-haiku-latest",
  available: () => Boolean(process.env.AI_ANTHROPIC_API_KEY),
  async complete(request, signal) {
    const model = process.env.AI_ANTHROPIC_MODEL ?? "claude-3-5-haiku-latest";
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.AI_ANTHROPIC_API_KEY ?? "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: request.maxTokens ?? 300,
        temperature: request.temperature ?? 0.4,
        system: request.messages.find((message) => message.role === "system")?.content,
        messages: request.messages
          .filter((message) => message.role !== "system")
          .map((message) => ({ role: message.role === "assistant" ? "assistant" : "user", content: message.content })),
      }),
      signal: signal ?? AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`anthropic: ${response.status}`);
    const data = (await response.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((block) => block.type === "text")?.text?.trim();
    if (!text) throw new Error("anthropic: réponse vide");
    return { text, provider: "anthropic", model };
  },
};

