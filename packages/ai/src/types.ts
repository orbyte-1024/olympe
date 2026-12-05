// One contract for every provider. Server-only: keys never reach web or mobile clients.

export type AiRole = "system" | "user" | "assistant";

export type AiMessage = { role: AiRole; content: string };

/** A tool the model may call, described with a JSON Schema for its arguments. */
export type AiTool = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type AiToolCall = { name: string; arguments: unknown };

export type GenerateRequest = {
  messages: readonly AiMessage[];
  tools?: readonly AiTool[];
  maxTokens?: number;
  temperature?: number;
};

export type GenerateOptions = {
  /** Cancels every pending and future attempt. */
  signal?: AbortSignal;
};

export type GenerateResult = {
  text: string;
  toolCalls: AiToolCall[];
  provider: string;
  model: string;
};

/** Why one attempt failed; drives fallback and key cooldown, and is safe to log. */
export type FailureReason = "rate_limit" | "server" | "timeout" | "network" | "auth" | "bad_request" | "empty";

export class AttemptError extends Error {
  constructor(
    readonly reason: FailureReason,
    readonly status?: number,
  ) {
    super(status ? `${reason} (${status})` : reason);
    this.name = "AttemptError";
  }
}

/** Every provider failed or none is configured. `code` is stable for the UI; no secret or prompt inside. */
export class AiUnavailableError extends Error {
  readonly code = "ai_unavailable";

  constructor(readonly reasons: readonly string[]) {
    super("The assistant is unavailable right now.");
    this.name = "AiUnavailableError";
  }
}
