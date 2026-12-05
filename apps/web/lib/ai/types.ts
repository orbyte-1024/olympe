export type AiRole = "system" | "user" | "assistant";

export type AiMessage = { role: AiRole; content: string };

export type AiRequest = {
  messages: readonly AiMessage[];
  maxTokens?: number;
  temperature?: number;
};

export type AiResult = { text: string; provider: string; model: string };

/** Contrat commun : un fournisseur sait dire s'il est configuré, et répondre. */
export type AiProvider = {
  id: string;
  model: string;
  available(): boolean;
  complete(request: AiRequest, signal?: AbortSignal): Promise<AiResult>;
};
