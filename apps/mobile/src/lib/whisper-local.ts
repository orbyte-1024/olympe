import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Directory, File, Paths } from 'expo-file-system';

import { api } from './api';
import { loadLocalEngine, transcribeRecording, type LocalEngine, type WhisperModule } from './dictation';

// Quantized multilingual base model (~57 MB): handles fr and en offline; mg is weaker, the server does better.
const MODEL_NAME = 'ggml-base-q5_1.bin';
const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_NAME}`;
const modelDir = () => new Directory(Paths.document, 'whisper');
const modelFile = () => new File(modelDir(), MODEL_NAME);

/** Expo Go has no whisper.rn native code: only development and store builds can run it. */
export const localWhisperSupported = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export function isModelDownloaded() {
  return localWhisperSupported && modelFile().exists;
}

/** Downloads the model once (Wi-Fi advised); a partial file never takes the final name. */
export async function downloadModel() {
  const dir = modelDir();
  if (!dir.exists) dir.create({ intermediates: true });
  const partial = new File(dir, `${MODEL_NAME}.part`);
  if (partial.exists) partial.delete();
  try {
    await File.downloadFileAsync(MODEL_URL, partial);
    await partial.move(modelFile());
  } catch (error) {
    if (partial.exists) partial.delete();
    throw error;
  }
}

let engine: LocalEngine | null = null;

async function localEngine() {
  // Only a loaded engine is cached, so a model downloaded later is picked up.
  engine ??= await loadLocalEngine({
    nativeAvailable: localWhisperSupported,
    modelUri: modelFile().uri,
    modelExists: () => modelFile().exists,
    // whisper.rn only exports subpaths ("./*"), so the entry is `whisper.rn/index`. Lazy require:
    // evaluated on first use, inside loadLocalEngine's try, and its raw TS source is not type-checked here.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    importWhisper: async () => require('whisper.rn/index') as WhisperModule,
  });
  return engine;
}

async function serverTranscribe(wavUri: string, language: string) {
  const form = new FormData();
  // React Native's FormData reads the file from its URI.
  form.append('audio', { uri: wavUri, name: 'dictation.wav', type: 'audio/wav' } as unknown as Blob);
  form.append('language', language);
  return (await api.transcribe(form)).text;
}

export function deleteRecording(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Cache directory: the system clears it anyway.
  }
}

/** Transcribes a WAV recording locally or on the server, then deletes it. */
export function transcribeWav(wavUri: string, language: string, online: boolean) {
  return transcribeRecording(wavUri, language, { local: localEngine, online, server: serverTranscribe, deleteFile: deleteRecording });
}
