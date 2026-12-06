import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { Directory, DownloadTask, File, Paths, type DownloadPauseState } from 'expo-file-system';
import * as Network from 'expo-network';
import type { LlamaContext } from 'llama.rn';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import {
  ACTIONS_JSON_SCHEMA,
  downloadBlocker,
  LOCAL_MODEL,
  SYSTEM_PROMPT,
  unsupportedReason,
  type DownloadBlocker,
  type LocalModel,
  type Unsupported,
} from './local-llm-core';

export type LocalModelState =
  | { status: 'unsupported'; reason: Unsupported }
  | { status: 'missing' | 'installed' | 'failed' }
  | { status: 'downloading' | 'paused'; written: number };

const RESUME_KEY = 'olympe:local-llm:resume';
type Resume = { task: DownloadPauseState; written: number };

// The model lives in app storage, never in the bundle: Android removes it with the app.
const modelDir = () => new Directory(Paths.document, 'llm');
const modelFile = () => new File(modelDir(), LOCAL_MODEL.name);
const partialFile = () => new File(modelDir(), `${LOCAL_MODEL.name}.part`);

const unsupported = unsupportedReason({
  // Expo Go has no llama.rn native code: only development and store builds can run it.
  nativeAvailable: Constants.executionEnvironment !== ExecutionEnvironment.StoreClient,
  os: Platform.OS,
  totalMemory: Device.totalMemory,
  cpuArchitectures: Device.supportedCpuArchitectures,
});

let state: LocalModelState = unsupported
  ? { status: 'unsupported', reason: unsupported }
  : modelFile().exists
    ? { status: 'installed' }
    : { status: 'missing' };
const listeners = new Set<() => void>();
const setState = (next: LocalModelState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

async function readResume(): Promise<Resume | null> {
  const saved = await AsyncStorage.getItem(RESUME_KEY).catch(() => null);
  return saved ? (JSON.parse(saved) as Resume) : null;
}

// A download paused before the app closed shows as paused on the next launch.
if (state.status === 'missing') {
  void readResume().then((resume) => {
    if (resume && state.status === 'missing') setState({ status: 'paused', written: resume.written });
  });
}

export function useLocalModel() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

let active: DownloadTask | null = null;

/** Starts or resumes the download. Returns why it cannot start, or null once it has ended or paused. */
export async function downloadLocalModel(): Promise<DownloadBlocker | null> {
  if (unsupported || active) return null;
  const [network, resume] = await Promise.all([Network.getNetworkStateAsync(), readResume()]);
  const blocker = downloadBlocker(network.type === Network.NetworkStateType.WIFI, Paths.availableDiskSpace, resume?.written ?? 0);
  if (blocker) return blocker;

  if (!modelDir().exists) modelDir().create({ intermediates: true });
  let written = resume?.written ?? 0;
  const onProgress = ({ bytesWritten }: { bytesWritten: number }) => {
    written = bytesWritten;
    setState({ status: 'downloading', written });
  };
  if (!resume && partialFile().exists) partialFile().delete();
  const task = resume
    ? DownloadTask.fromSavable(resume.task, { onProgress })
    : File.createDownloadTask(LOCAL_MODEL.url, partialFile(), { onProgress });
  active = task;
  setState({ status: 'downloading', written });
  try {
    const file = resume ? await task.resumeAsync() : await task.downloadAsync();
    if (file === null) {
      await AsyncStorage.setItem(RESUME_KEY, JSON.stringify({ task: task.savable(), written } satisfies Resume));
      setState({ status: 'paused', written });
      return null;
    }
    await AsyncStorage.removeItem(RESUME_KEY);
    // A cut connection can end with a short file: never install a truncated model.
    if (file.size !== LOCAL_MODEL.bytes) throw new Error(`Model size ${file.size}, expected ${LOCAL_MODEL.bytes}.`);
    file.move(modelFile());
    setState({ status: 'installed' });
  } catch {
    await AsyncStorage.removeItem(RESUME_KEY).catch(() => undefined);
    if (partialFile().exists) partialFile().delete();
    // Deleting during a download cancels it: that is not a failure to report.
    if (state.status !== 'missing') setState({ status: 'failed' });
  } finally {
    active = null;
    task.release();
  }
  return null;
}

export function pauseLocalModelDownload() {
  active?.pause();
}

let context: Promise<LlamaContext> | null = null;

/** Cancels any download, unloads the model and frees its storage. */
export async function deleteLocalModel() {
  setState(unsupported ? { status: 'unsupported', reason: unsupported } : { status: 'missing' });
  active?.cancel();
  const loaded = context;
  context = null;
  await loaded?.then((llama) => llama.release()).catch(() => undefined);
  await AsyncStorage.removeItem(RESUME_KEY).catch(() => undefined);
  for (const file of [modelFile(), partialFile()]) if (file.exists) file.delete();
}

/** The installed model, loaded on first use; null when missing, unsupported or failing to load. */
export async function loadLocalModel(): Promise<LocalModel | null> {
  if (unsupported || !modelFile().exists) return null;
  context ??= import('llama.rn').then(({ initLlama }) => initLlama({ model: modelFile().uri, n_ctx: 1024, n_gpu_layers: 0 }));
  try {
    const llama = await context;
    return {
      async complete(message) {
        const { text } = await llama.completion({
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: message },
          ],
          n_predict: 128,
          temperature: 0,
          response_format: { type: 'json_schema', json_schema: { strict: true, schema: ACTIONS_JSON_SCHEMA } },
        });
        return text;
      },
    };
  } catch {
    context = null; // corrupt file or not enough memory right now: the parser answers, retry next time
    return null;
  }
}
