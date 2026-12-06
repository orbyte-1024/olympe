import { describe, expect, it, vi } from 'vitest';

import { atlasCurriculum } from '@olympe/atlas';
import {
  type AtlasCacheManifest,
  CacheBudgetExceededError,
  createAtlasOfflineCache,
  isLessonAvailableOffline,
  lessonMediaAssets,
  type AtlasCacheRepository,
  type AtlasMediaDownloader,
  type AtlasNetworkType,
  type OfflineMediaAsset,
} from './atlas-cache-core';

function curriculumWithRealMedia() {
  const signs = atlasCurriculum.signs.map((sign) => ({
    ...sign,
    media: {
      ...sign.media,
      placeholder: false,
      src: `https://media.test/${sign.id}.${sign.media.kind}`,
      ...(sign.media.secondAngle === undefined
            ? {}
            : {
                secondAngle: {
                  ...sign.media.secondAngle,
                  src: `https://media.test/${sign.id}-second.mp4`,
                },
              }),
    },
  }));
  const mediaBySource = new Map(
    signs.map((sign, index) => [
      atlasCurriculum.signs[index]!.media.src,
      sign.media,
    ]),
  );
  return {
    ...atlasCurriculum,
    version: 2,
    signs,
    exercises: atlasCurriculum.exercises.map((exercise) =>
      exercise.type === 'match-pairs'
            ? {
                ...exercise,
                pairs: exercise.pairs.map((pair) => ({
                  ...pair,
                  media: mediaBySource.get(pair.media.src) ?? pair.media,
                })),
              }
            : exercise,
    ),
  };
}

class MemoryRepository implements AtlasCacheRepository {
  manifest: AtlasCacheManifest | null = null;
  removed: string[] = [];

  async load() {
    return this.manifest;
  }

  async save(manifest: AtlasCacheManifest) {
    this.manifest = structuredClone(manifest);
  }

  async removeFiles(uris: readonly string[]) {
    this.removed.push(...uris);
  }
}

function dependencies(options?: {
  network?: AtlasNetworkType;
  maxBytes?: number;
  estimateBytes?: number | null;
  download?: AtlasMediaDownloader['download'];
}) {
  const curriculum = curriculumWithRealMedia();
  const repository = new MemoryRepository();
  let network = options?.network ?? 'wifi';
  const downloaded: string[] = [];
  const downloader: AtlasMediaDownloader = {
    estimateBytes: vi.fn(async () => options?.estimateBytes ?? 10),
    download: options?.download
      ? vi.fn(options.download)
      : vi.fn(async (asset: OfflineMediaAsset, destination: string) => {
          downloaded.push(asset.url);
          return { uri: `file://${destination}`, bytes: 10 };
        }),
  };
  const cache = createAtlasOfflineCache({
    curriculum,
    repository,
    downloader,
    networkType: async () => network,
    maxBytes: options?.maxBytes,
  });
  return {
    cache,
    curriculum,
    repository,
    downloader,
    downloaded,
    setNetwork(next: AtlasNetworkType) {
      network = next;
    },
  };
}

describe('lessonMediaAssets', () => {
  it('does not queue placeholder media and includes a real second angle', () => {
    expect(lessonMediaAssets(atlasCurriculum.lessons[0]!, atlasCurriculum)).toEqual([]);

    const { curriculum } = dependencies();
    const lesson = curriculum.lessons.find((item) => item.id === 'lesson-emergencies-2')!;
    const assets = lessonMediaAssets(lesson, curriculum);
    expect(assets.some((asset) => asset.key === 'sign-ambulance:second')).toBe(true);
    expect(new Set(assets.map((asset) => asset.url)).size).toBe(assets.length);
    expect(assets.every((asset) => asset.url.startsWith('https://media.test/'))).toBe(true);
  });

  it('skips YouTube embeds that the player streams instead of downloading', () => {
    const lesson = atlasCurriculum.lessons.find((item) => item.id === 'lesson-malagasy-1')!;
    expect(lessonMediaAssets(lesson, atlasCurriculum)).toEqual([]);
  });

  it('includes sign choices used by a lesson exercise even when they are from another lesson', () => {
    const { curriculum } = dependencies();
    const lesson = curriculum.lessons.find((item) => item.id === 'lesson-greetings-2')!;
    const assets = lessonMediaAssets(lesson, curriculum);

    expect(assets.some((asset) => asset.url.includes('sign-hello'))).toBe(true);
    expect(assets.some((asset) => asset.url.includes('sign-goodbye'))).toBe(true);
  });
});

describe('isLessonAvailableOffline', () => {
  it('allows bundled lessons with no downloadable media and fully cached lessons', () => {
    expect(isLessonAvailableOffline({ mediaCount: 0, downloaded: false })).toBe(true);
    expect(isLessonAvailableOffline({ mediaCount: 3, downloaded: true })).toBe(true);
  });

  it('does not allow starting a lesson with uncached media offline', () => {
    expect(isLessonAvailableOffline({ mediaCount: 3, downloaded: false })).toBe(false);
  });
});

describe('createAtlasOfflineCache', () => {
  it('requires Wi-Fi by default and stores nothing on cellular', async () => {
    const setup = dependencies({ network: 'cellular' });
    const result = await setup.cache.downloadLesson(
      setup.curriculum.lessons[0]!.id,
      { wifiOnly: true },
    );

    expect(result.status).toBe('wifi-required');
    expect(setup.downloader.download).not.toHaveBeenCalled();
  });

  it('keeps completed files and resumes a package after a later file fails', async () => {
    const setup = dependencies();
    let attempts = 0;
    const download = vi.fn(async (asset: OfflineMediaAsset, destination: string) => {
      attempts += 1;
      if (attempts === 2) throw new Error('network interrupted');
      setup.downloaded.push(asset.url);
      return { uri: `file://${destination}`, bytes: 10 };
    });
    const cache = createAtlasOfflineCache({
      curriculum: setup.curriculum,
      repository: setup.repository,
      downloader: { ...setup.downloader, download },
      networkType: async () => 'wifi',
    });
    const lessonId = setup.curriculum.lessons[0]!.id;

    await expect(
      cache.downloadLesson(lessonId, { wifiOnly: false }),
    ).rejects.toThrow('network interrupted');
    expect((await cache.lessonState(lessonId)).downloadedMediaCount).toBe(1);

    const result = await cache.downloadLesson(lessonId, { wifiOnly: false });
    expect(result.status).toBe('complete');
    expect((await cache.lessonState(lessonId)).downloaded).toBe(true);
    expect(download).toHaveBeenCalledTimes(
      lessonMediaAssets(setup.curriculum.lessons[0]!, setup.curriculum).length + 1,
    );
  });

  it('rejects a package that exceeds the storage budget before downloading', async () => {
    const setup = dependencies({ maxBytes: 15, estimateBytes: 10 });
    await expect(
      setup.cache.downloadLesson(setup.curriculum.lessons[0]!.id, {
        wifiOnly: false,
      }),
    ).rejects.toBeInstanceOf(CacheBudgetExceededError);
    expect(setup.downloader.download).not.toHaveBeenCalled();
  });

  it('invalidates and removes stale curriculum media', async () => {
    const setup = dependencies();
    setup.repository.manifest = {
      curriculumVersion: 1,
      lessons: {
        'lesson-old': {
          lessonId: 'lesson-old',
          curriculumVersion: 1,
          assets: { 'old.mp4': { uri: 'file:///old.mp4', bytes: 12 } },
        },
      },
    };

    await setup.cache.refresh();

    expect(setup.repository.removed).toEqual(['file:///old.mp4']);
    expect(await setup.cache.usageBytes()).toBe(0);
    expect(setup.repository.manifest?.curriculumVersion).toBe(2);
  });

  it('clears saved lesson media and reports its usage as zero', async () => {
    const setup = dependencies();
    const lessonId = setup.curriculum.lessons[0]!.id;
    await setup.cache.downloadLesson(lessonId, { wifiOnly: false });
    await setup.cache.clear();

    expect(await setup.cache.usageBytes()).toBe(0);
    expect(setup.repository.removed.length).toBeGreaterThan(0);
    expect((await setup.cache.lessonState(lessonId)).downloaded).toBe(false);
  });

});
