import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ATLAS_CACHE_BUDGET_BYTES,
  type CacheResult,
} from '@/lib/atlas-cache-core';
import {
  clearAtlasDownloads,
  downloadAtlasLesson,
  estimateAtlasLessonBytes,
  formatAtlasBytes,
  getAtlasLessonCacheState,
  pauseAtlasLessonDownload,
  removeAtlasLessonDownload,
  useAtlasCache,
} from '@/lib/atlas-cache';
import {
  setAtlasAccessibility,
  useAtlasAccessibility,
} from '@/lib/atlas-accessibility';
import { atlasMessage } from '@/lib/atlas-i18n';
import { atlasTextStyle, type AtlasTheme } from '@/lib/atlas-theme';
import { useConnection } from '@/lib/network';
import { useLiteMode } from '@/lib/lite-mode';

type LessonCacheState = Awaited<ReturnType<typeof getAtlasLessonCacheState>>;

export function OfflineCacheCard({
  lessonId,
  theme,
  showClearAll = false,
}: {
  lessonId: string;
  theme: AtlasTheme;
  showClearAll?: boolean;
}) {
  const { settings } = useAtlasAccessibility();
  const cache = useAtlasCache();
  const connection = useConnection();
  const liteMode = useLiteMode(connection);
  const canEstimate =
    connection.online && liteMode.ready && !liteMode.lite;
  const [lessonCache, setLessonCache] = useState<LessonCacheState | null>(null);
  const [estimatedBytes, setEstimatedBytes] = useState<number | null>(null);
  const [estimateReady, setEstimateReady] = useState(false);
  const [notice, setNotice] = useState<'wifi' | 'empty' | null>(null);
  const t = (key: string, values?: Record<string, string | number>) =>
    atlasMessage(settings.locale, key, values);

  useEffect(() => {
    if (!cache.ready || !canEstimate) return;
    let active = true;
    void estimateAtlasLessonBytes(lessonId)
      .then((estimate) => {
        if (!active) return;
        setEstimatedBytes(estimate);
        setEstimateReady(true);
      })
      .catch(() => {
        if (!active) return;
        setEstimatedBytes(null);
        setEstimateReady(true);
      });
    return () => {
      active = false;
    };
  }, [
    canEstimate,
    lessonId,
    cache.ready,
    cache.usageBytes,
  ]);

  useEffect(() => {
    if (!cache.ready) return;
    let active = true;
    void getAtlasLessonCacheState(lessonId)
      .then((state) => {
        if (active) setLessonCache(state);
      })
      .catch(() => {
        if (active) setLessonCache(null);
      });
    return () => {
      active = false;
    };
  }, [lessonId, cache.ready, cache.usageBytes, cache.mediaUris]);

  async function download(): Promise<void> {
    setNotice(null);
    try {
      const result: CacheResult = await downloadAtlasLesson(lessonId, {
        wifiOnly: !settings.allowCellularDownloads,
      });
      if (result.status === 'wifi-required') setNotice('wifi');
      if (result.status === 'empty') setNotice('empty');
    } catch {
      // The cache store exposes a localized error state to this component.
    }
  }

  function confirmClear(): void {
    Alert.alert(t('cache.title'), t('cache.clearConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('cache.clear'),
        style: 'destructive',
        onPress: () => void clearAtlasDownloads().catch(() => undefined),
      },
    ]);
  }

  const progress = cache.progress[lessonId];
  const sizeText =
    estimatedBytes === null
      ? t('cache.estimateUnknown')
      : t('cache.estimate', {
          size: formatAtlasBytes(estimatedBytes, settings.locale),
        });
  const usageText = t('cache.usage', {
    used: formatAtlasBytes(cache.usageBytes, settings.locale),
    budget: formatAtlasBytes(ATLAS_CACHE_BUDGET_BYTES, settings.locale),
  });
  const errorMessage =
    cache.error === 'budget'
      ? t('cache.budgetExceeded')
      : cache.error === 'load'
        ? t('cache.loadError')
        : cache.error === 'remove'
          ? t('cache.removeError')
          : cache.error === 'clear'
            ? t('cache.clearError')
            : cache.error === 'download'
              ? t('cache.error')
              : null;

  return (
    <View style={[styles.root, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
      <Text style={[atlasTextStyle(settings, 17), { color: theme.text, fontWeight: '700' }]}>
        {t('cache.title')}
      </Text>
      <Text style={[atlasTextStyle(settings, 14), { color: theme.textSecondary }]}>
        {t('cache.description')}
      </Text>
      <Text style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
        {cache.ready && (estimateReady || !canEstimate)
          ? sizeText
          : t('common.loading')}
      </Text>
      <Text style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
        {usageText}
      </Text>

      {lessonCache?.mediaCount === 0 && (
        <Text style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
          {t('cache.empty')}
        </Text>
      )}
      {lessonCache?.downloaded && (
        <Text accessibilityRole="text" style={[atlasTextStyle(settings, 13), { color: theme.success }]}>
          {t('cache.downloaded')}
        </Text>
      )}
      {notice === 'wifi' && (
        <Text accessibilityRole="alert" style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
          {t('cache.wifiOnly')}
        </Text>
      )}
      {notice === 'empty' && (
        <Text accessibilityRole="text" style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
          {t('cache.empty')}
        </Text>
      )}

      {progress !== undefined && (
        <View accessibilityLiveRegion="polite">
          <Text style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
            {t('cache.progress', {
              loaded: progress.loadedFiles,
              total: progress.totalFiles,
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('cache.pause')}
            onPress={() => void pauseAtlasLessonDownload(lessonId).catch(() => undefined)}
            style={[styles.secondaryButton, { borderColor: theme.border }]}
          >
            <Text style={[atlasTextStyle(settings, 14), { color: theme.text }]}>
              {t('cache.pause')}
            </Text>
          </Pressable>
        </View>
      )}

      {errorMessage !== null && (
        <Text accessibilityRole="alert" style={[atlasTextStyle(settings, 13), { color: theme.danger }]}>
          {errorMessage}
        </Text>
      )}

      {showClearAll && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t('cache.allowCellular')}
          accessibilityState={{ checked: settings.allowCellularDownloads }}
          onPress={() =>
            void setAtlasAccessibility({
              allowCellularDownloads: !settings.allowCellularDownloads,
            })
          }
          style={styles.toggle}
        >
          <Text style={[atlasTextStyle(settings, 13), { color: theme.text, flex: 1 }]}>
            {t('cache.allowCellular')}
          </Text>
          <Text style={[atlasTextStyle(settings, 14), { color: theme.brand }]}>
            {settings.allowCellularDownloads ? '✓' : '○'}
          </Text>
        </Pressable>
      )}

      {progress === undefined && lessonCache !== null && lessonCache.mediaCount > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(
            lessonCache.downloadedMediaCount > 0 ? 'cache.resume' : 'cache.download',
          )}
          disabled={lessonCache.downloaded}
          onPress={() => void download()}
          style={[
            styles.primaryButton,
            { backgroundColor: theme.brand, opacity: lessonCache.downloaded ? 0.6 : 1 },
          ]}
        >
          <Text style={[atlasTextStyle(settings, 14), { color: theme.brandText, fontWeight: '700' }]}>
            {t(lessonCache.downloadedMediaCount > 0 ? 'cache.resume' : 'cache.download')}
          </Text>
        </Pressable>
      )}

      {progress === undefined &&
        lessonCache !== null &&
        lessonCache.downloadedMediaCount > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('cache.remove')}
          onPress={() => void removeAtlasLessonDownload(lessonId).catch(() => undefined)}
          style={[styles.secondaryButton, { borderColor: theme.border }]}
        >
          <Text style={[atlasTextStyle(settings, 14), { color: theme.text }]}>
            {t('cache.remove')}
          </Text>
        </Pressable>
      )}

      {showClearAll &&
        Object.keys(cache.progress).length === 0 &&
        cache.usageBytes > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('cache.clear')}
          onPress={confirmClear}
          style={[styles.secondaryButton, { borderColor: theme.border }]}
        >
          <Text style={[atlasTextStyle(settings, 14), { color: theme.text }]}>
            {t('cache.clear')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  toggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  primaryButton: {
    minHeight: 48,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  secondaryButton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
});
