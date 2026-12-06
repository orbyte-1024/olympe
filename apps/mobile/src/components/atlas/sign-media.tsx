import { useEvent } from 'expo';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  resolveMediaPresentation,
  youTubeVideoId,
  type SignItem,
} from '@olympe/contracts';
import { getLearningAids } from '@olympe/atlas';
import { useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { useAtlasCache } from '@/lib/atlas-cache';
import { atlasMessage } from '@/lib/atlas-i18n';
import { shouldReduceMotion } from '@/lib/motion-preference';
import { useSystemReducedMotion } from '@/lib/reduced-motion';
import { atlasTextStyle, type AtlasTheme } from '@/lib/atlas-theme';

export function SignMedia({
  sign,
  learnerLevel,
  theme,
}: {
  sign: SignItem;
  learnerLevel: number;
  theme: AtlasTheme;
}) {
  const { settings } = useAtlasAccessibility();
  const cache = useAtlasCache();
  const systemReducedMotion = useSystemReducedMotion();
  const locale = settings.locale;
  const t = (key: string) => atlasMessage(locale, key);
  const [preferSecondAngle, setPreferSecondAngle] = useState(false);
  const [slowMotionOverride, setSlowMotionOverride] = useState<boolean | null>(null);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const aids = sign.validatedBySigner ? getLearningAids(sign, learnerLevel) : null;
  const slowMotion = slowMotionOverride ?? aids?.slowMotion ?? false;
  const presentation = resolveMediaPresentation(sign.media, {
    slowMotion,
    preferSecondAngle,
  });
  const youTubeId = youTubeVideoId(presentation.src);
  const secondAngle = preferSecondAngle ? sign.media.secondAngle : undefined;
  const mediaSource = secondAngle?.src ?? sign.media.src;
  const source = cache.mediaUris[mediaSource] ?? mediaSource;
  const failed = failedSource === source;
  const onFailure = useCallback(() => setFailedSource(source), [source]);
  const canSlowDown =
    presentation.canSlowDown ||
    (sign.difficulty === 3 && presentation.kind === 'video');
  const shouldLoop = presentation.loop || sign.difficulty === 3;
  const activePlaybackRate = slowMotion && canSlowDown ? 0.5 : 1;
  const reducedMotion = shouldReduceMotion(
    settings.reduceMotion,
    systemReducedMotion,
  );

  if (sign.media.placeholder) {
    return (
      <View
        accessibilityLabel={t('media.placeholderFor').replace('{word}', sign.translations[locale])}
        style={[styles.placeholder, { borderColor: theme.border, backgroundColor: theme.background }]}
      >
        <Text style={[atlasTextStyle(settings, 12), styles.badge, { color: theme.text }]}>
          {t('media.placeholderBadge')}
        </Text>
        <Text style={[atlasTextStyle(settings, 14), { color: theme.textSecondary, textAlign: 'center' }]}>
          {t('media.placeholderNote')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {failed ? (
        <Text accessibilityRole="alert" style={[atlasTextStyle(settings, 14), { color: theme.danger }]}>
          {t('media.unavailable')}
        </Text>
      ) : youTubeId !== null ? (
        <View
          style={[styles.embed, { borderColor: theme.border, backgroundColor: theme.background }]}
        >
          <Text style={[atlasTextStyle(settings, 14), { color: theme.textSecondary, textAlign: 'center' }]}>
            {sign.media.captions[locale]}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('media.watchOnYouTube').replace(
              '{word}',
              sign.translations[locale],
            )}
            onPress={() => {
              void WebBrowser.openBrowserAsync(
                `https://www.youtube.com/watch?v=${youTubeId}`,
              ).catch(() => setFailedSource(source));
            }}
            style={[styles.control, { backgroundColor: theme.brand, borderColor: theme.brand }]}
          >
            <Text style={[atlasTextStyle(settings, 14), { color: theme.brandText }]}>
              {t('media.watchOnYouTube').replace('{word}', sign.translations[locale])}
            </Text>
          </Pressable>
        </View>
      ) : presentation.kind === 'video' ? (
        <VideoPresentation
          source={source}
          loop={shouldLoop && !reducedMotion}
          playbackRate={activePlaybackRate}
          autoPlay={!reducedMotion}
          accessibilityLabel={t('media.demonstration').replace(
            '{word}',
            sign.translations[locale],
          )}
          canReplay={presentation.canReplay}
          theme={theme}
          onFailure={onFailure}
        />
      ) : (
        <Image
          source={{ uri: source }}
          contentFit="contain"
          accessibilityLabel={sign.media.alt[locale]}
          onError={() => setFailedSource(source)}
          style={[styles.image, { backgroundColor: theme.background }]}
        />
      )}

      {canSlowDown && presentation.kind === 'video' && !failed && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('media.slowMotion')}
          accessibilityState={{ selected: slowMotion }}
          onPress={() => setSlowMotionOverride((value) => !(value ?? aids?.slowMotion ?? false))}
          style={[
            styles.control,
            {
              backgroundColor: slowMotion ? theme.brand : theme.background,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={[atlasTextStyle(settings, 13), { color: slowMotion ? theme.brandText : theme.text }]}>
            {t('media.slowMotion')}
          </Text>
        </Pressable>
      )}
      {presentation.hasSecondAngle && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(preferSecondAngle ? 'media.primaryAngle' : 'media.secondAngle')}
          accessibilityState={{ selected: preferSecondAngle }}
          onPress={() => setPreferSecondAngle((value) => !value)}
          style={[styles.control, { backgroundColor: theme.background, borderColor: theme.border }]}
        >
          <Text style={[atlasTextStyle(settings, 13), { color: theme.text }]}>
            {t(preferSecondAngle ? 'media.primaryAngle' : 'media.secondAngle')}
          </Text>
        </Pressable>
      )}

      {sign.validatedBySigner && (
        <>
          <Text style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
            {sign.media.captions[locale]}
          </Text>
          <Text accessibilityLabel={sign.gestureDescription[locale]} style={[atlasTextStyle(settings, 14), { color: theme.text }]}>
            {sign.gestureDescription[locale]}
          </Text>
          {aids?.textHint !== null && aids?.textHint !== undefined && (
            <Text style={[atlasTextStyle(settings, 13), { color: theme.textSecondary }]}>
              {aids.textHint[locale]}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

function VideoPresentation({
  source,
  loop,
  playbackRate,
  autoPlay,
  accessibilityLabel,
  canReplay,
  theme,
  onFailure,
}: {
  source: string;
  loop: boolean;
  playbackRate: number;
  autoPlay: boolean;
  accessibilityLabel: string;
  canReplay: boolean;
  theme: AtlasTheme;
  onFailure(): void;
}) {
  const { settings } = useAtlasAccessibility();
  const t = (key: string) => atlasMessage(settings.locale, key);
  const player = useVideoPlayer(source, (instance) => {
    instance.muted = true;
    instance.loop = loop;
    instance.playbackRate = playbackRate;
    if (autoPlay) instance.play();
  });
  const { status } = useEvent(player, 'statusChange', {
    status: player.status,
  });

  useEffect(() => {
    synchronizePlayer(player, { autoPlay, loop, playbackRate });
  }, [autoPlay, loop, player, playbackRate]);

  useEffect(() => {
    if (status === 'error') onFailure();
  }, [onFailure, status]);

  return (
    <View style={styles.videoContainer}>
      <VideoView
        accessibilityLabel={accessibilityLabel}
        contentFit="contain"
        nativeControls
        player={player}
        style={styles.video}
      />
      {canReplay && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('media.replay')}
          onPress={() => replayPlayer(player)}
          style={[styles.control, { backgroundColor: theme.background, borderColor: theme.border }]}
        >
          <Text style={[atlasTextStyle(settings, 13), { color: theme.text }]}>
            {t('media.replay')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function synchronizePlayer(
  player: VideoPlayer,
  options: { autoPlay: boolean; loop: boolean; playbackRate: number },
): void {
  player.muted = true;
  player.loop = options.loop;
  player.playbackRate = options.playbackRate;
  if (options.autoPlay && !player.playing) player.play();
  if (!options.autoPlay && player.playing) player.pause();
}

function replayPlayer(player: VideoPlayer): void {
  player.currentTime = 0;
  player.play();
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  videoContainer: { gap: 10 },
  video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16 },
  embed: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    alignItems: 'center',
  },
  placeholder: {
    minHeight: 150,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  badge: {
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
    fontWeight: '700',
  },
  control: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
