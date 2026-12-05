// Dictation lifecycle with every native piece injected, so it runs under unit tests.

export type DictationError = 'empty' | 'offline_no_model' | 'failed';
export type DictationResult = { text: string; source: 'local' | 'server' } | { error: DictationError };

/** On-device speech-to-text engine (whisper.rn on a development build). */
export type LocalEngine = { transcribe: (wavUri: string, language: string) => Promise<string> };

/** Minimal slice of whisper.rn used here. */
export type WhisperModule = {
  initWhisper: (options: { filePath: string }) => Promise<{
    transcribe: (path: string, options: { language: string }) => { promise: Promise<{ result: string }> };
  }>;
};

type LoadDeps = {
  /** Expo Go ships without the whisper.rn native module. */
  nativeAvailable: boolean;
  modelUri: string;
  modelExists: () => boolean;
  importWhisper: () => Promise<WhisperModule>;
};

/** The local engine, or null when the native module or the downloaded model is missing. */
export async function loadLocalEngine({ nativeAvailable, modelUri, modelExists, importWhisper }: LoadDeps): Promise<LocalEngine | null> {
  if (!nativeAvailable || !modelExists()) return null;
  try {
    const whisper = await importWhisper();
    const context = await whisper.initWhisper({ filePath: modelUri });
    return {
      async transcribe(wavUri, language) {
        const { result } = await context.transcribe(wavUri, { language }).promise;
        return result;
      },
    };
  } catch {
    return null; // module not linked in this build, or a corrupt model: the server takes over
  }
}

type TranscribeDeps = {
  local: () => Promise<LocalEngine | null>;
  online: boolean;
  server: (wavUri: string, language: string) => Promise<string>;
  /** Deletes the recording; must not throw. */
  deleteFile: (uri: string) => void;
};

/**
 * Local Whisper first (works offline), then /api/stt when online. The WAV recording is
 * deleted in every case, success or failure, so no raw audio stays on the device.
 */
export async function transcribeRecording(wavUri: string, language: string, deps: TranscribeDeps): Promise<DictationResult> {
  try {
    const engine = await deps.local().catch(() => null);
    if (engine) {
      const text = await engine.transcribe(wavUri, language).catch(() => null);
      if (text !== null) return text.trim() ? { text: text.trim(), source: 'local' } : { error: 'empty' };
    }
    if (!deps.online) return { error: 'offline_no_model' };
    const text = (await deps.server(wavUri, language)).trim();
    return text ? { text, source: 'server' } : { error: 'empty' };
  } catch {
    return { error: 'failed' };
  } finally {
    deps.deleteFile(wavUri);
  }
}

/** Appends dictated text after what was typed, separated by a space. */
export function insertTranscript(current: string, transcript: string, maxLength = Infinity) {
  const separator = current && !/\s$/.test(current) ? ' ' : '';
  return `${current}${separator}${transcript.trim()}`.slice(0, maxLength);
}
