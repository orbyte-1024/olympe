import { KeyPool } from "./key-pool";
import { callProvider, providersFromEnv, type ProviderConfig } from "./providers";
import {
  AiUnavailableError,
  AttemptError,
  type FailureReason,
  type GenerateOptions,
  type GenerateRequest,
  type GenerateResult,
} from "./types";

/** One structured log line per attempt. Never contains prompts, answers or keys. */
export type AttemptLog = {
  event: "ai.attempt";
  provider: string;
  attempt: number;
  latencyMs: number;
  outcome: "success" | "failure";
  reason?: FailureReason;
};

export type ChainOptions = {
  providers: readonly ProviderConfig[];
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Keys tried per provider and request before falling back to the next provider. */
  maxAttemptsPerProvider?: number;
  fetch?: typeof fetch;
  log?: (entry: AttemptLog) => void;
  now?: () => number;
};

// How long a key sits out after a failure. Bad requests and empty answers are not the key's fault.
const COOLDOWN_MS: Record<FailureReason, number> = {
  rate_limit: 60_000,
  auth: 10 * 60_000,
  server: 15_000,
  timeout: 15_000,
  network: 15_000,
  bad_request: 0,
  empty: 0,
};

const defaultLog = (entry: AttemptLog) => console.info(JSON.stringify(entry));

export function createAi({
  providers,
  timeoutMs = 12_000,
  maxAttemptsPerProvider = 2,
  fetch: fetchImpl = fetch,
  log = defaultLog,
  now = Date.now,
}: ChainOptions) {
  // Pools live as long as the chain, so rotation and cooldowns carry over between requests.
  const pools = new Map(providers.map((provider) => [provider.id, new KeyPool(provider.keys, now)]));

  async function generate(request: GenerateRequest, { signal }: GenerateOptions = {}): Promise<GenerateResult> {
    const reasons: string[] = [];

    for (const provider of providers) {
      const pool = pools.get(provider.id)!;
      const attempts = Math.min(pool.size, maxAttemptsPerProvider);

      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        signal?.throwIfAborted();
        const key = pool.next();
        if (!key) {
          reasons.push(`${provider.id}:cooling_down`);
          break;
        }

        const started = now();
        const attemptSignal = signal
          ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
          : AbortSignal.timeout(timeoutMs);

        try {
          const result = await callProvider(provider, key, request, attemptSignal, fetchImpl);
          pool.succeed(key);
          log({ event: "ai.attempt", provider: provider.id, attempt, latencyMs: now() - started, outcome: "success" });
          return result;
        } catch (error) {
          signal?.throwIfAborted(); // the caller gave up: no fallback, no cooldown
          const reason: FailureReason = error instanceof AttemptError ? error.reason : "network";
          log({ event: "ai.attempt", provider: provider.id, attempt, latencyMs: now() - started, outcome: "failure", reason });
          reasons.push(`${provider.id}:${reason}`);
          if (COOLDOWN_MS[reason] === 0) break;
          pool.fail(key, COOLDOWN_MS[reason]);
        }
      }
    }

    throw new AiUnavailableError(reasons.length > 0 ? reasons : ["no_provider_configured"]);
  }

  return { generate, providers: providers.map((provider) => provider.id) };
}

/** Chain configured from GROQ_*, GEMINI_*, OPENROUTER_* and NVIDIA_* environment variables. */
export function createAiFromEnv(env: Record<string, string | undefined> = process.env) {
  return createAi({ providers: providersFromEnv(env) });
}
