export const ELEVENLABS_OUTPUT_FORMATS = ["mp3_22050_32", "mp3_44100_64"] as const;
export type ElevenLabsOutputFormat = (typeof ELEVENLABS_OUTPUT_FORMATS)[number];

export type ElevenLabsErrorCode = "invalid_text" | "no_keys" | "all_keys_paused" | "exhausted";

export class ElevenLabsError extends Error {
  readonly code: ElevenLabsErrorCode;
  readonly status?: number;
  readonly cause?: unknown;

  constructor(code: ElevenLabsErrorCode, options: { status?: number; cause?: unknown } = {}) {
    super(`ElevenLabs request failed: ${code}`);
    this.name = "ElevenLabsError";
    this.code = code;
    this.status = options.status;
    this.cause = options.cause;
  }
}

export type ElevenLabsClientOptions = {
  apiKeys: readonly string[];
  voiceId?: string;
  modelId?: string;
  outputFormat?: ElevenLabsOutputFormat;
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  cooldownMs?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
};

const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";
const DEFAULT_MODEL_ID = "eleven_multilingual_v2";
const DEFAULT_OUTPUT_FORMAT: ElevenLabsOutputFormat = "mp3_44100_64";
const DEFAULT_COOLDOWN_MS = 30_000;
const DEFAULT_BASE_DELAY_MS = 150;
const DEFAULT_MAX_DELAY_MS = 1_200;

export function parseApiKeys(raw: string | undefined): string[] {
  return [...new Set((raw ?? "").split(",").map((key) => key.trim()).filter(Boolean))];
}

/**
 * ElevenLabs client with circular API key rotation. A key that answers 429 or 5xx is
 * paused temporarily and the next key takes over after a short exponential backoff.
 */
export class ElevenLabsClient {
  private readonly apiKeys: string[];
  private readonly voiceId: string;
  private readonly modelId: string;
  private readonly outputFormat: ElevenLabsOutputFormat;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly cooldownMs: number;
  private readonly baseDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly pausedUntil = new Map<string, number>();
  private cursor = 0;

  constructor(options: ElevenLabsClientOptions) {
    this.apiKeys = parseApiKeys(options.apiKeys.join(","));
    this.voiceId = options.voiceId ?? DEFAULT_VOICE_ID;
    this.modelId = options.modelId ?? DEFAULT_MODEL_ID;
    this.outputFormat = options.outputFormat ?? DEFAULT_OUTPUT_FORMAT;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
    this.baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
    this.maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
  }

  static fromEnv(env: NodeJS.ProcessEnv = process.env): ElevenLabsClient {
    return new ElevenLabsClient({
      apiKeys: parseApiKeys(env.ELEVENLABS_API_KEYS),
      voiceId: env.ELEVENLABS_VOICE_ID,
      modelId: env.ELEVENLABS_MODEL_ID,
    });
  }

  get keyCount(): number {
    return this.apiKeys.length;
  }

  async synthesize(text: string, signal?: AbortSignal): Promise<ArrayBuffer> {
    const clean = text.trim();
    if (!clean) throw new ElevenLabsError("invalid_text");
    if (this.apiKeys.length === 0) throw new ElevenLabsError("no_keys");

    const start = this.cursor % this.apiKeys.length;
    this.cursor = (start + 1) % this.apiKeys.length;

    let attempts = 0;
    let lastStatus: number | undefined;
    let lastError: unknown;

    for (let offset = 0; offset < this.apiKeys.length; offset += 1) {
      const key = this.apiKeys[(start + offset) % this.apiKeys.length];
      if (!key) continue;
      if ((this.pausedUntil.get(key) ?? 0) > this.now()) continue;

      if (attempts > 0) {
        const delay = Math.min(this.maxDelayMs, this.baseDelayMs * 2 ** (attempts - 1));
        if (delay > 0) await this.sleep(delay);
      }
      attempts += 1;

      let response: Response;
      try {
        response = await this.fetchImpl(this.endpoint(), {
          method: "POST",
          headers: {
            "xi-api-key": key,
            "Content-Type": "application/json",
            Accept: "audio/mpeg",
          },
          body: JSON.stringify({
            text: clean,
            model_id: this.modelId,
            voice_settings: {
              stability: 0.45,
              similarity_boost: 0.75,
              style: 0.1,
              use_speaker_boost: true,
            },
          }),
          cache: "no-store",
          signal,
        });
      } catch (error) {
        lastError = error;
        continue;
      }

      if (response.ok) {
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength > 0) return buffer;
        lastStatus = response.status;
        continue;
      }

      lastStatus = response.status;
      if (response.status === 429 || response.status >= 500) {
        this.pausedUntil.set(key, this.now() + this.cooldownMs);
      }
    }

    if (attempts === 0) throw new ElevenLabsError("all_keys_paused");
    throw new ElevenLabsError("exhausted", { status: lastStatus, cause: lastError });
  }

  private endpoint(): string {
    return `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(this.voiceId)}?output_format=${this.outputFormat}`;
  }
}
