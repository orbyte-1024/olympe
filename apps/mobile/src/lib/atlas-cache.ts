import AsyncStorage from '@react-native-async-storage/async-storage';
import { atlasCurriculum } from '@olympe/atlas';
import {
  Directory,
  DownloadTask,
  File,
  Paths,
  type DownloadPauseState,
} from 'expo-file-system';
import * as Network from 'expo-network';
import { useSyncExternalStore } from 'react';

import {
  ATLAS_CACHE_BUDGET_BYTES,
  CacheBudgetExceededError,
  createAtlasOfflineCache,
  lessonMediaAssets,
  type AtlasCacheManifest,
  type AtlasCacheRepository,
  type AtlasMediaDownloader,
  type AtlasNetworkType,
  type CachedLessonPackage,
  type CachedMediaAsset,
  type CacheResult,
  type DownloadProgress,
} from './atlas-cache-core';
import { API_BASE_URL } from './api';

const MANIFEST_KEY = 'atlas:media-cache';
const RESUME_KEY = 'atlas:media-cache:resume';

type CacheError = 'load' | 'download' | 'budget' | 'remove' | 'clear';
type CacheSnapshot = {
  ready: boolean;
  usageBytes: number;
  mediaUris: Record<string, string>;
  progress: Record<string, DownloadProgress>;
  error: CacheError | null;
};

const INITIAL: CacheSnapshot = {
  ready: false,
  usageBytes: 0,
  mediaUris: {},
  progress: {},
  error: null,
};
const listeners = new Set<() => void>();
let snapshot = INITIAL;
const activeDownloads = new Map<string, DownloadTask>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseManifest(value: unknown): AtlasCacheManifest {
  if (
    !isRecord(value) ||
    typeof value.curriculumVersion !== 'number' ||
    !Number.isInteger(value.curriculumVersion) ||
    !isRecord(value.lessons)
  ) {
    throw new Error('Stored Atlas cache manifest is invalid.');
  }
  const lessons: Record<string, CachedLessonPackage> = {};
  for (const [lessonId, lesson] of Object.entries(value.lessons)) {
    if (
      !isRecord(lesson) ||
      lesson.lessonId !== lessonId ||
      lesson.curriculumVersion !== value.curriculumVersion ||
      !isRecord(lesson.assets)
    ) {
      throw new Error(`Stored Atlas cache package "${lessonId}" is invalid.`);
    }
    const assets: Record<string, CachedMediaAsset> = {};
    for (const [url, asset] of Object.entries(lesson.assets)) {
      if (
        !isRecord(asset) ||
        typeof asset.uri !== 'string' ||
        typeof asset.bytes !== 'number' ||
        !Number.isFinite(asset.bytes) ||
        asset.bytes < 0
      ) {
        throw new Error(`Stored Atlas media record for "${lessonId}" is invalid.`);
      }
      assets[url] = { uri: asset.uri, bytes: asset.bytes };
    }
    lessons[lessonId] = {
      lessonId,
      curriculumVersion: value.curriculumVersion,
      assets,
    };
  }
  return { curriculumVersion: value.curriculumVersion, lessons };
}

const repository: AtlasCacheRepository = {
  async load() {
    const stored = await AsyncStorage.getItem(MANIFEST_KEY);
    return stored === null ? null : parseManifest(JSON.parse(stored) as unknown);
  },
  save(manifest) {
    return AsyncStorage.setItem(MANIFEST_KEY, JSON.stringify(manifest));
  },
  async removeFiles(uris) {
    for (const uri of uris) {
      const file = new File(uri);
      if (file.exists) file.delete();
    }
  },
};

function resolveMediaUrl(source: string): string {
  if (/^https?:\/\//i.test(source)) return source;
  if (!API_BASE_URL) {
    throw new Error('The Atlas media server URL is not configured.');
  }
  return new URL(source, `${API_BASE_URL}/`).toString();
}

function extensionFor(kind: 'image' | 'video' | 'gif', url: string): string {
  if (kind === 'gif') return 'gif';
  const extension = new URL(url).pathname.split('.').pop()?.toLowerCase();
  const supported =
    kind === 'image'
      ? ['avif', 'jpeg', 'jpg', 'png', 'webp']
      : ['m4v', 'mov', 'mp4', 'webm'];
  return extension && supported.includes(extension)
    ? extension
    : kind === 'image'
      ? 'jpg'
      : 'mp4';
}

function fileDirectory(destination: string): Directory {
  const [version, lessonId] = destination.split('/');
  if (!version || !lessonId) throw new Error('Invalid Atlas cache destination.');
  const directory = new Directory(
    Paths.document,
    'atlas-media',
    encodeURIComponent(version),
    encodeURIComponent(lessonId),
  );
  directory.create({ idempotent: true, intermediates: true });
  return directory;
}

function restoredDownloadState(): Promise<Record<string, DownloadPauseState>> {
  return AsyncStorage.getItem(RESUME_KEY).then((stored) => {
    if (stored === null) return {};
    const value: unknown = JSON.parse(stored);
    if (!isRecord(value)) throw new Error('Stored Atlas download state is invalid.');
    return value as Record<string, DownloadPauseState>;
  });
}

let resumeStates = restoredDownloadState();

async function removeResumeStates(lessonId?: string): Promise<void> {
  const states = await resumeStates;
  const prefix =
    lessonId === undefined
      ? null
      : `${atlasCurriculum.version}/${lessonId}/`;
  let changed = false;
  for (const destination of Object.keys(states)) {
    if (prefix === null || destination.startsWith(prefix)) {
      delete states[destination];
      changed = true;
    }
  }
  if (!changed) return;
  await AsyncStorage.setItem(RESUME_KEY, JSON.stringify(states));
  resumeStates = Promise.resolve(states);
}

const downloader: AtlasMediaDownloader = {
  async estimateBytes(source) {
    const response = await fetch(resolveMediaUrl(source), { method: 'HEAD' });
    if (!response.ok) return null;
    const contentLength = response.headers.get('content-length');
    if (contentLength === null) return null;
    const bytes = Number(contentLength);
    return Number.isSafeInteger(bytes) && bytes >= 0 ? bytes : null;
  },
  async download(asset, destination, onProgress) {
    const url = resolveMediaUrl(asset.url);
    const directory = fileDirectory(destination);
    const fileName = destination.split('/')[2];
    if (!fileName) throw new Error('Invalid Atlas media filename.');
    const file = new File(directory, `${fileName}.${extensionFor(asset.kind, url)}`);
    const states = await resumeStates;
    const taskState = states[destination];
    if (!taskState && file.exists) file.delete();
    const task = taskState
      ? DownloadTask.fromSavable(taskState, {
          onProgress: ({ bytesWritten, totalBytes }) =>
            onProgress(bytesWritten, totalBytes >= 0 ? totalBytes : null),
        })
      : File.createDownloadTask(url, file, {
          onProgress: ({ bytesWritten, totalBytes }) =>
            onProgress(bytesWritten, totalBytes >= 0 ? totalBytes : null),
        });

    const lessonId = destination.split('/')[1];
    if (!lessonId) throw new Error('Invalid Atlas lesson destination.');
    activeDownloads.set(lessonId, task);
    try {
      const downloaded = taskState
        ? await task.resumeAsync()
        : await task.downloadAsync();
      if (downloaded === null) {
        throw new Error(`Atlas media download for "${asset.key}" was paused.`);
      }
      delete states[destination];
      await AsyncStorage.setItem(RESUME_KEY, JSON.stringify(states));
      resumeStates = Promise.resolve(states);
      return { uri: downloaded.uri, bytes: downloaded.size };
    } catch (error) {
      if (task.state === 'paused') {
        states[destination] = task.savable();
        await AsyncStorage.setItem(RESUME_KEY, JSON.stringify(states));
        resumeStates = Promise.resolve(states);
      }
      throw error;
    } finally {
      activeDownloads.delete(lessonId);
      task.release();
    }
  },
};

const cache = createAtlasOfflineCache({
  curriculum: atlasCurriculum,
  repository,
  downloader,
  async networkType(): Promise<AtlasNetworkType> {
    const network = await Network.getNetworkStateAsync();
    if (network.type === Network.NetworkStateType.WIFI) return 'wifi';
    if (network.type === Network.NetworkStateType.CELLULAR) return 'cellular';
    return network.type === Network.NetworkStateType.NONE ? 'none' : 'other';
  },
  maxBytes: ATLAS_CACHE_BUDGET_BYTES,
});

function publish(next: CacheSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function refreshAtlasCache(): Promise<void> {
  try {
    await cache.refresh();
    const states = await resumeStates;
    let resumeStateChanged = false;
    for (const destination of Object.keys(states)) {
      if (!destination.startsWith(`${atlasCurriculum.version}/`)) {
        delete states[destination];
        resumeStateChanged = true;
      }
    }
    if (resumeStateChanged) {
      await AsyncStorage.setItem(RESUME_KEY, JSON.stringify(states));
      resumeStates = Promise.resolve(states);
    }
    const usageBytes = await cache.usageBytes();
    const mediaUris: Record<string, string> = {};
    for (const lesson of atlasCurriculum.lessons) {
      for (const asset of lessonMediaAssets(lesson, atlasCurriculum)) {
        const uri = await cache.cachedUri(asset.url);
        if (uri !== null) mediaUris[asset.url] = uri;
      }
    }
    publish({ ...snapshot, ready: true, usageBytes, mediaUris, error: null });
  } catch (error) {
    publish({ ...snapshot, ready: true, error: 'load' });
    throw error;
  }
}

export async function estimateAtlasLessonBytes(lessonId: string): Promise<number | null> {
  return cache.estimateLessonBytes(lessonId);
}

export async function getAtlasLessonCacheState(lessonId: string) {
  return cache.lessonState(lessonId);
}

export async function downloadAtlasLesson(
  lessonId: string,
  options: { wifiOnly: boolean },
): Promise<CacheResult> {
  const progress: DownloadProgress = {
    loadedFiles: 0,
    totalFiles: 0,
    bytesLoaded: 0,
    bytesTotal: null,
  };
  publish({
    ...snapshot,
    progress: { ...snapshot.progress, [lessonId]: progress },
    error: null,
  });
  try {
    const result = await cache.downloadLesson(lessonId, {
      wifiOnly: options.wifiOnly,
      onProgress(nextProgress) {
        publish({
          ...snapshot,
          progress: { ...snapshot.progress, [lessonId]: nextProgress },
        });
      },
    });
    if (result.status === 'wifi-required') {
      const nextProgress = { ...snapshot.progress };
      delete nextProgress[lessonId];
      publish({
        ...snapshot,
        progress: nextProgress,
      });
      return result;
    }
    const nextProgress = { ...snapshot.progress };
    delete nextProgress[lessonId];
    publish({ ...snapshot, progress: nextProgress });
    await refreshAtlasCache();
    return result;
  } catch (error) {
    const nextProgress = { ...snapshot.progress };
    delete nextProgress[lessonId];
    const kind = error instanceof CacheBudgetExceededError ? 'budget' : 'download';
    publish({ ...snapshot, progress: nextProgress, error: kind });
    throw error;
  }
}

export async function pauseAtlasLessonDownload(lessonId: string): Promise<void> {
  const task = activeDownloads.get(lessonId);
  if (task === undefined || task.state !== 'active') return;
  try {
    await task.pauseAsync();
  } catch (error) {
    publish({ ...snapshot, error: 'download' });
    throw error;
  }
}

export async function removeAtlasLessonDownload(lessonId: string): Promise<void> {
  try {
    await cache.removeLesson(lessonId);
    await removeResumeStates(lessonId);
    await refreshAtlasCache();
  } catch (error) {
    publish({ ...snapshot, error: 'remove' });
    throw error;
  }
}

export async function clearAtlasDownloads(): Promise<void> {
  try {
    await cache.clear();
    await removeResumeStates();
    await refreshAtlasCache();
  } catch (error) {
    publish({ ...snapshot, error: 'clear' });
    throw error;
  }
}

export function formatAtlasBytes(bytes: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'megabyte',
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(bytes / (1024 * 1024));
}

export function useAtlasCache(): CacheSnapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => INITIAL);
}
