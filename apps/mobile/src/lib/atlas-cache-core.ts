import {
  youTubeVideoId,
  type AtlasCurriculum,
  type AtlasLesson,
  type MediaKind,
  type MediaSource,
  type SignItem,
} from '@olympe/contracts';

export const ATLAS_CACHE_BUDGET_BYTES = 128 * 1024 * 1024;

export type OfflineMediaAsset = {
  key: string;
  url: string;
  kind: MediaKind;
};

export type CachedMediaAsset = {
  uri: string;
  bytes: number;
};

export type CachedLessonPackage = {
  lessonId: string;
  curriculumVersion: number;
  assets: Record<string, CachedMediaAsset>;
};

export type AtlasCacheManifest = {
  curriculumVersion: number;
  lessons: Record<string, CachedLessonPackage>;
};

export type AtlasNetworkType = 'wifi' | 'cellular' | 'other' | 'none';

export type DownloadProgress = {
  loadedFiles: number;
  totalFiles: number;
  bytesLoaded: number;
  bytesTotal: number | null;
};

export type CacheResult =
  | { status: 'complete'; loadedFiles: number; totalFiles: number }
  | { status: 'empty'; loadedFiles: 0; totalFiles: 0 }
  | { status: 'wifi-required'; loadedFiles: number; totalFiles: number };

export function isLessonAvailableOffline(state: {
  mediaCount: number;
  downloaded: boolean;
}): boolean {
  return state.mediaCount === 0 || state.downloaded;
}

export interface AtlasCacheRepository {
  load(): Promise<AtlasCacheManifest | null>;
  save(manifest: AtlasCacheManifest): Promise<void>;
  removeFiles(uris: readonly string[]): Promise<void>;
}

export interface AtlasMediaDownloader {
  estimateBytes(url: string): Promise<number | null>;
  download(
    asset: OfflineMediaAsset,
    destination: string,
    onProgress: (bytesLoaded: number, bytesTotal: number | null) => void,
  ): Promise<CachedMediaAsset>;
}

export type AtlasOfflineCache = {
  refresh(): Promise<void>;
  estimateLessonBytes(lessonId: string): Promise<number | null>;
  lessonState(lessonId: string): Promise<{
    availableOffline: boolean;
    downloaded: boolean;
    mediaCount: number;
    downloadedMediaCount: number;
  }>;
  downloadLesson(
    lessonId: string,
    options: {
      wifiOnly: boolean;
      onProgress?: (progress: DownloadProgress) => void;
    },
  ): Promise<CacheResult>;
  removeLesson(lessonId: string): Promise<void>;
  clear(): Promise<void>;
  usageBytes(): Promise<number>;
  cachedUri(url: string): Promise<string | null>;
};

export class CacheBudgetExceededError extends Error {
  constructor() {
    super('Atlas lesson cache budget would be exceeded.');
    this.name = 'CacheBudgetExceededError';
  }
}

export function lessonMediaAssets(
  lesson: AtlasLesson,
  curriculum: AtlasCurriculum,
): OfflineMediaAsset[] {
  const signsById = new Map(
    curriculum.signs.map((sign) => [sign.id, sign] as const),
  );
  const assets = new Map<string, OfflineMediaAsset>();

  for (const signId of lesson.signIds) {
    const sign = signsById.get(signId);
    if (sign === undefined) continue;
    addSignMedia(assets, sign);
  }
  for (const exercise of curriculum.exercises) {
    if (exercise.lessonId !== lesson.id) continue;
    if (exercise.type === 'match-pairs') {
      for (const pair of exercise.pairs) {
        addMedia(assets, `${exercise.id}:${pair.id}`, pair.media);
      }
      continue;
    }
    const exerciseSign = signsById.get(exercise.signId);
    if (exerciseSign !== undefined) addSignMedia(assets, exerciseSign);
    for (const choice of exercise.choices) {
      if (choice.signId === undefined) continue;
      const choiceSign = signsById.get(choice.signId);
      if (choiceSign !== undefined) addSignMedia(assets, choiceSign);
    }
  }

  return [...assets.values()];
}

function addSignMedia(
  assets: Map<string, OfflineMediaAsset>,
  sign: SignItem,
): void {
  addMedia(assets, `${sign.id}:primary`, sign.media, `${sign.id}:second`);
}

function addMedia(
  assets: Map<string, OfflineMediaAsset>,
  key: string,
  media: MediaSource,
  secondAngleKey = `${key}:second`,
): void {
  if (media.placeholder) return;
  // YouTube embeds are streamed by the player, not downloadable files.
  if (youTubeVideoId(media.src) !== null) return;
  if (!assets.has(media.src)) {
    assets.set(media.src, { key, url: media.src, kind: media.kind });
  }
  if (media.secondAngle !== undefined && !assets.has(media.secondAngle.src)) {
    assets.set(media.secondAngle.src, {
      key: secondAngleKey,
      url: media.secondAngle.src,
      kind: media.secondAngle.kind,
    });
  }
}

function emptyManifest(curriculumVersion: number): AtlasCacheManifest {
  return { curriculumVersion, lessons: {} };
}

export function createAtlasOfflineCache(input: {
  curriculum: AtlasCurriculum;
  repository: AtlasCacheRepository;
  downloader: AtlasMediaDownloader;
  networkType(): Promise<AtlasNetworkType>;
  maxBytes?: number;
}): AtlasOfflineCache {
  const { curriculum, repository, downloader, networkType } = input;
  const maxBytes = input.maxBytes ?? ATLAS_CACHE_BUDGET_BYTES;
  let manifest: AtlasCacheManifest | null = null;
  const lessonById = new Map(curriculum.lessons.map((lesson) => [lesson.id, lesson]));

  async function getManifest(): Promise<AtlasCacheManifest> {
    if (manifest !== null) return manifest;
    await refresh();
    if (manifest === null) throw new Error('Atlas cache manifest was not initialized.');
    return manifest;
  }

  async function refresh(): Promise<void> {
    const stored = await repository.load();
    if (stored === null) {
      manifest = emptyManifest(curriculum.version);
      return;
    }
    if (stored.curriculumVersion !== curriculum.version) {
      const uris = Object.values(stored.lessons).flatMap((lesson) =>
        Object.values(lesson.assets).map((asset) => asset.uri),
      );
      await repository.removeFiles(uris);
      manifest = emptyManifest(curriculum.version);
      await repository.save(manifest);
      return;
    }
    manifest = stored;
  }

  function getLesson(lessonId: string): AtlasLesson {
    const lesson = lessonById.get(lessonId);
    if (lesson === undefined) throw new Error(`Unknown Atlas lesson "${lessonId}".`);
    return lesson;
  }

  function assetsForLesson(lessonId: string): OfflineMediaAsset[] {
    return lessonMediaAssets(getLesson(lessonId), curriculum);
  }

  function cachedAssets(
    current: AtlasCacheManifest,
    lessonId: string,
  ): Record<string, CachedMediaAsset> {
    return current.lessons[lessonId]?.assets ?? {};
  }

  async function usageBytes(): Promise<number> {
    const current = await getManifest();
    return Object.values(current.lessons).reduce(
      (total, lesson) =>
        total +
        Object.values(lesson.assets).reduce(
          (lessonTotal, asset) => lessonTotal + asset.bytes,
          0,
        ),
      0,
    );
  }

  return {
    refresh,

    async estimateLessonBytes(lessonId) {
      const current = await getManifest();
      const assets = assetsForLesson(lessonId).filter(
        (asset) => cachedAssets(current, lessonId)[asset.url] === undefined,
      );
      if (assets.length === 0) return 0;
      const estimates = await Promise.all(
        assets.map((asset) => downloader.estimateBytes(asset.url)),
      );
      if (estimates.some((estimate) => estimate === null)) return null;
      return estimates.reduce<number>((total, estimate) => total + estimate!, 0);
    },

    async lessonState(lessonId) {
      const current = await getManifest();
      const assets = assetsForLesson(lessonId);
      const downloadedMediaCount = assets.filter(
        (asset) => cachedAssets(current, lessonId)[asset.url] !== undefined,
      ).length;
      return {
        availableOffline: downloadedMediaCount === assets.length,
        downloaded: assets.length > 0 && downloadedMediaCount === assets.length,
        mediaCount: assets.length,
        downloadedMediaCount,
      };
    },

    async downloadLesson(lessonId, options) {
      const assets = assetsForLesson(lessonId);
      if (assets.length === 0) {
        return { status: 'empty', loadedFiles: 0, totalFiles: 0 };
      }

      const current = await getManifest();
      const packageAssets = cachedAssets(current, lessonId);
      const missing = assets.filter((asset) => packageAssets[asset.url] === undefined);
      if (missing.length === 0) {
        return { status: 'complete', loadedFiles: assets.length, totalFiles: assets.length };
      }

      if (options.wifiOnly && (await networkType()) !== 'wifi') {
        return {
          status: 'wifi-required',
          loadedFiles: assets.length - missing.length,
          totalFiles: assets.length,
        };
      }

      const estimate = await Promise.all(
        missing.map((asset) => downloader.estimateBytes(asset.url)),
      );
      const knownEstimate = estimate.reduce<number>(
        (total, bytes) => total + (bytes ?? 0),
        0,
      );
      if (await usageBytes() + knownEstimate > maxBytes) {
        throw new CacheBudgetExceededError();
      }

      let bytesLoaded = 0;
      let bytesTotal = estimate.some((bytes) => bytes === null)
        ? null
        : estimate.reduce<number>((total, bytes) => total + (bytes ?? 0), 0);
      let loadedFiles = assets.length - missing.length;
      let completedBytes = 0;

      for (let index = 0; index < missing.length; index += 1) {
        const asset = missing[index]!;
        const destination = `${curriculum.version}/${lessonId}/${encodeURIComponent(asset.key)}`;
        const downloaded = await downloader.download(
          asset,
          destination,
          (fileBytesLoaded, fileBytesTotal) => {
            bytesLoaded = completedBytes + fileBytesLoaded;
            if (fileBytesTotal !== null && bytesTotal === null) {
              const remainingEstimate = estimate
                .slice(index + 1)
                .reduce<number>((total, bytes) => total + (bytes ?? 0), 0);
              bytesTotal = completedBytes + fileBytesTotal + remainingEstimate;
            }
            options.onProgress?.({
              loadedFiles,
              totalFiles: assets.length,
              bytesLoaded,
              bytesTotal,
            });
          },
        );

        const nextUsed = (await usageBytes()) + downloaded.bytes;
        if (nextUsed > maxBytes) {
          await repository.removeFiles([downloaded.uri]);
          throw new CacheBudgetExceededError();
        }

        const nextPackage: CachedLessonPackage = {
          lessonId,
          curriculumVersion: curriculum.version,
          assets: {
            ...cachedAssets(current, lessonId),
            [asset.url]: downloaded,
          },
        };
        current.lessons[lessonId] = nextPackage;
        manifest = current;
        await repository.save(current);

        completedBytes += downloaded.bytes;
        bytesLoaded = completedBytes;
        loadedFiles += 1;
        options.onProgress?.({
          loadedFiles,
          totalFiles: assets.length,
          bytesLoaded,
          bytesTotal,
        });
      }
      return { status: 'complete', loadedFiles, totalFiles: assets.length };
    },

    async removeLesson(lessonId) {
      const current = await getManifest();
      const assets = current.lessons[lessonId]?.assets;
      if (assets === undefined) return;
      await repository.removeFiles(Object.values(assets).map((asset) => asset.uri));
      delete current.lessons[lessonId];
      manifest = current;
      await repository.save(current);
    },

    async clear() {
      const current = await getManifest();
      const uris = Object.values(current.lessons).flatMap((lesson) =>
        Object.values(lesson.assets).map((asset) => asset.uri),
      );
      await repository.removeFiles(uris);
      manifest = emptyManifest(curriculum.version);
      await repository.save(manifest);
    },

    usageBytes,

    async cachedUri(url) {
      const current = await getManifest();
      for (const lesson of Object.values(current.lessons)) {
        const cached = lesson.assets[url];
        if (cached !== undefined) return cached.uri;
      }
      return null;
    },
  };
}
