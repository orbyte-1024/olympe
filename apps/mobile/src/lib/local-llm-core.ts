// Local model rules with every native piece injected, so they run under unit tests.
import { parseCommands } from '@inclusion-kit/ai/commands';
import { assistantActionSchema, type AssistantAction } from '@olympe/contracts';

/** Qwen2.5 0.5B Instruct, 4-bit: small enough for a 3 GB phone, good enough to map a sentence to a command. */
export const LOCAL_MODEL = {
  name: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
  // Pinned commit: the size below is checked after download.
  url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf',
  bytes: 491_400_032,
} as const;

/** The model takes about 1 GB once loaded; below 3 GB the system kills the app. */
export const MIN_MEMORY_BYTES = 3 * 1024 ** 3;
/** Free space to keep after the download, so the phone does not fill up. */
export const STORAGE_MARGIN_BYTES = 200 * 1024 ** 2;
/** llama.rn only ships these Android ABIs. */
const SUPPORTED_ABIS = ['arm64-v8a', 'x86_64'];

export type DeviceInfo = {
  /** False in Expo Go, which has no llama.rn native code. */
  nativeAvailable: boolean;
  os: string;
  totalMemory: number | null;
  cpuArchitectures: string[] | null;
};
export type Unsupported = 'build' | 'platform' | 'cpu' | 'memory';

/** Why this phone cannot run the model, or null when it can. */
export function unsupportedReason({ nativeAvailable, os, totalMemory, cpuArchitectures }: DeviceInfo): Unsupported | null {
  if (!nativeAvailable) return 'build';
  if (os !== 'android') return 'platform';
  if (!cpuArchitectures?.some((abi) => SUPPORTED_ABIS.includes(abi))) return 'cpu';
  if (totalMemory === null || totalMemory < MIN_MEMORY_BYTES) return 'memory';
  return null;
}

export type DownloadBlocker = 'not_wifi' | 'storage';

/** The download runs on Wi-Fi only, and only when the model fits with room to spare. */
export function downloadBlocker(onWifi: boolean, freeBytes: number, alreadyBytes = 0): DownloadBlocker | null {
  if (!onWifi) return 'not_wifi';
  if (freeBytes < LOCAL_MODEL.bytes - alreadyBytes + STORAGE_MARGIN_BYTES) return 'storage';
  return null;
}

/** Answers with JSON naming the commands, nothing else. */
export const SYSTEM_PROMPT = [
  'You turn an accessibility request (French, Malagasy or English) into commands for a reading app.',
  'Commands: set_language (locale fr, mg or en), change_text_size (step 1 bigger, -1 smaller), read_page, stop_reading.',
  'Reply with JSON only: {"actions":[...]}. Use an empty list when the request asks for anything else.',
].join('\n');

/** Grammar given to llama.rn: the model cannot produce anything outside these four commands. */
export const ACTIONS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    actions: {
      type: 'array',
      maxItems: 4,
      items: {
        oneOf: [
          { type: 'object', properties: { type: { const: 'set_language' }, locale: { enum: ['fr', 'mg', 'en'] } }, required: ['type', 'locale'] },
          { type: 'object', properties: { type: { const: 'change_text_size' }, step: { enum: [1, -1] } }, required: ['type', 'step'] },
          { type: 'object', properties: { type: { const: 'read_page' } }, required: ['type'] },
          { type: 'object', properties: { type: { const: 'stop_reading' } }, required: ['type'] },
        ],
      },
    },
  },
  required: ['actions'],
} as const;

/** Returns the model's raw text for one request. */
export type LocalModel = { complete: (message: string) => Promise<string> };

const actionsSchema = assistantActionSchema.array();

/**
 * The local model first; its output is checked against the same contract as the server's.
 * No model, a failure, invalid JSON or no command: the deterministic parser answers.
 */
export async function localCommands(message: string, model: LocalModel | null): Promise<AssistantAction[]> {
  if (model) {
    try {
      const parsed = actionsSchema.safeParse((JSON.parse(await model.complete(message)) as { actions?: unknown }).actions);
      if (parsed.success && parsed.data.length) return parsed.data;
    } catch {
      // Inference or JSON failed: the parser below still answers.
    }
  }
  return parseCommands(message);
}
