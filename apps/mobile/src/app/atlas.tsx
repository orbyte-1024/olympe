import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  atlasCurriculum,
  isLessonUnlocked,
} from '@olympe/atlas';
import type {
  AtlasExercise,
  AtlasLesson,
  AtlasMatchPairsExercise,
} from '@olympe/contracts';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { getAtlasStepAnnouncement } from '@/lib/atlas-announcements';
import {
  downloadAtlasLesson,
  getAtlasLessonCacheState,
  refreshAtlasCache,
  useAtlasCache,
} from '@/lib/atlas-cache';
import { isLessonAvailableOffline } from '@/lib/atlas-cache-core';
import { useConnection } from '@/lib/network';
import { useLiteMode } from '@/lib/lite-mode';
import { authClient } from '@/lib/api';
import {
  atlasProgressActions,
  refreshAtlasProgressSyncStatus,
  setAtlasProgressOnline,
  setAtlasProgressSyncActive,
  useAtlasProgress,
} from '@/lib/atlas-progress';
import { atlasMessage } from '@/lib/atlas-i18n';
import { getAtlasTheme, atlasTextStyle } from '@/lib/atlas-theme';
import { AccessibilityPanel } from '@/components/atlas/accessibility-panel';
import { OfflineCacheCard } from '@/components/atlas/offline-cache-card';
import { SignMedia } from '@/components/atlas/sign-media';

type ChoiceExercise = Extract<AtlasExercise, { choices: unknown[] }>;

export default function AtlasScreen() {
  const router = useRouter();
  const { settings } = useAtlasAccessibility();
  const progress = useAtlasProgress();
  const cache = useAtlasCache();
  const connection = useConnection();
  const { data: authSession, isPending: sessionPending } = authClient.useSession();
  const liteMode = useLiteMode(connection);
  const systemScheme = useColorScheme();
  const theme = getAtlasTheme(settings.contrast, systemScheme);
  const t = (key: string, values?: Record<string, string | number>) =>
    atlasMessage(settings.locale, key, values);
  const [fontsLoaded] = useFonts({
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
  });
  const [selectedMatchSign, setSelectedMatchSign] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchHadError, setMatchHadError] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);
  const [matchRetryCorrect, setMatchRetryCorrect] = useState<boolean | null>(null);
  const [retryingExerciseId, setRetryingExerciseId] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState<{
    exerciseId: string;
    choiceId: string;
    correct: boolean;
  } | null>(null);
  const [offlinePlayable, setOfflinePlayable] = useState<Record<string, boolean>>({});
  const [offlineAvailabilityError, setOfflineAvailabilityError] = useState(false);
  const [availabilityRefreshToken, setAvailabilityRefreshToken] = useState(0);
  const hasSession = Boolean(authSession);

  useEffect(() => {
    setAtlasProgressOnline(connection.online);
  }, [connection.online]);

  useEffect(() => {
    const shouldSync = progress.ready && !sessionPending && hasSession;
    setAtlasProgressSyncActive(shouldSync);
    if (!shouldSync) return;
    void refreshAtlasProgressSyncStatus();
    return () => setAtlasProgressSyncActive(false);
  }, [hasSession, progress.ready, sessionPending]);

  const session = progress.session;
  const lesson = session
    ? atlasCurriculum.lessons.find((item) => item.id === session.lessonId)
    : undefined;
  const stepAnnouncement =
    session !== null && lesson !== undefined
      ? getAtlasStepAnnouncement(
          session,
          lesson,
          settings.locale,
          retryAttempt,
          matchFeedback,
        )
      : null;
  const lessonExercises = useMemo(
    () =>
      lesson?.exerciseIds
        .map((id) => atlasCurriculum.exercises.find((exercise) => exercise.id === id))
        .filter((exercise): exercise is AtlasExercise => exercise !== undefined) ?? [],
    [lesson],
  );
  const currentExercise =
    session?.phase === 'exercises'
      ? lessonExercises[session.exerciseIndex]
      : undefined;
  const lessonStepCount = lesson
    ? lesson.signIds.length + lesson.exerciseIds.length
    : 0;
  const currentLessonStep =
    session?.phase === 'summary'
      ? lessonStepCount
      : session?.phase === 'study'
        ? session.studyIndex
        : session && lesson
          ? lesson.signIds.length + session.exerciseIndex
          : 0;
  const nextPrefetchLessonId =
    session?.phase === 'summary'
      ? atlasCurriculum.lessons.find(
          (item) =>
            item.id !== session.lessonId &&
            !progress.progress.completedLessonIds.includes(item.id) &&
            isLessonUnlocked(atlasCurriculum, progress.progress, item),
        )?.id
      : undefined;

  useEffect(() => {
    if (progress.ready && stepAnnouncement !== null) {
      AccessibilityInfo.announceForAccessibility(stepAnnouncement);
    }
  }, [progress.ready, stepAnnouncement]);

  useEffect(() => {
    void refreshAtlasCache().catch((error: unknown) => {
      console.warn('Atlas offline cache could not be refreshed.', error);
    });
  }, []);

  useEffect(() => {
    if (!cache.ready) return;
    let active = true;
    void Promise.all(
      atlasCurriculum.lessons.map(async (item) => {
        const state = await getAtlasLessonCacheState(item.id);
        return [item.id, isLessonAvailableOffline(state)] as const;
      }),
    )
      .then((entries) => {
        if (!active) return;
        setOfflinePlayable(Object.fromEntries(entries));
        setOfflineAvailabilityError(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.warn('Atlas offline lesson availability could not be loaded.', error);
        setOfflineAvailabilityError(true);
      });
    return () => {
      active = false;
    };
  }, [
    availabilityRefreshToken,
    cache.mediaUris,
    cache.ready,
    cache.usageBytes,
  ]);

  useEffect(() => {
    if (
      !nextPrefetchLessonId ||
      !connection.online ||
      !liteMode.ready ||
      liteMode.lite
    ) {
      return;
    }
    void downloadAtlasLesson(nextPrefetchLessonId, { wifiOnly: true }).catch(
      (error: unknown) => {
        console.warn('Atlas next lesson prefetch failed.', error);
      },
    );
  }, [
    connection.online,
    liteMode.lite,
    liteMode.ready,
    nextPrefetchLessonId,
  ]);
  function textStyle(size: number, color = theme.text) {
    return [atlasTextStyle(settings, size), { color }];
  }

  function button(
    label: string,
    action: () => void,
    options: { disabled?: boolean; secondary?: boolean; accessibilityLabel?: string } = {},
  ) {
    const disabled = options.disabled ?? false;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={options.accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={action}
        style={[
          styles.button,
          {
            backgroundColor: options.secondary ? theme.background : theme.brand,
            borderColor: options.secondary ? theme.border : theme.brand,
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <Text
          style={[
            atlasTextStyle(settings, 15),
            {
              color: options.secondary ? theme.text : theme.brandText,
              fontWeight: '700',
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  function card(children: ReactNode) {
    return (
      <View
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}
      >
        {children}
      </View>
    );
  }

  function goToPath() {
    atlasProgressActions.leaveLesson();
    setSelectedMatchSign(null);
    setMatchedIds([]);
    setMatchHadError(false);
    setMatchFeedback(null);
    setMatchRetryCorrect(null);
    setRetryingExerciseId(null);
    setRetryAttempt(null);
  }

  function beginLesson(lessonToStart: AtlasLesson) {
    atlasProgressActions.startLesson(lessonToStart.id);
    setSelectedMatchSign(null);
    setMatchedIds([]);
    setMatchHadError(false);
    setMatchFeedback(null);
    setMatchRetryCorrect(null);
    setRetryingExerciseId(null);
    setRetryAttempt(null);
  }

  function triggerAnswerHaptic(correct: boolean) {
    void Haptics.notificationAsync(
      correct
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error,
    ).catch((error: unknown) => {
      console.warn('Atlas answer haptic feedback failed.', error);
    });
  }

  function answerChoice(
    exercise: ChoiceExercise,
    choiceId: string,
  ) {
    const correct = choiceId === exercise.correctChoiceId;
    const alreadyAnswered = session?.answers.some(
      (answer) => answer.exerciseId === exercise.id,
    );
    if (alreadyAnswered) {
      setRetryAttempt({ exerciseId: exercise.id, choiceId, correct });
    } else {
      atlasProgressActions.answerExercise(exercise.id, choiceId, correct);
    }
    triggerAnswerHaptic(correct);
  }

  function answerMatch(exercise: AtlasMatchPairsExercise) {
    const alreadyAnswered = session?.answers.some(
      (answer) => answer.exerciseId === exercise.id,
    );
    if (alreadyAnswered) {
      setMatchRetryCorrect(!matchHadError);
    } else {
      atlasProgressActions.answerExercise(
        exercise.id,
        'all-pairs-matched',
        !matchHadError,
      );
    }
  }

  function selectMatchWord(exercise: AtlasMatchPairsExercise, pairId: string) {
    if (
      selectedMatchSign === null ||
      matchedIds.includes(pairId) ||
      matchRetryCorrect === true ||
      (retryingExerciseId !== null && retryingExerciseId !== exercise.id)
    ) return;
    if (selectedMatchSign === pairId) {
      const nextMatched = [...matchedIds, pairId];
      setMatchedIds(nextMatched);
      triggerAnswerHaptic(true);
      setMatchFeedback(
        nextMatched.length === exercise.pairs.length && matchHadError
          ? t('exercises.incorrect')
          : t('exercises.correct'),
      );
      if (nextMatched.length === exercise.pairs.length) answerMatch(exercise);
    } else {
      setMatchHadError(true);
      const correctPair = exercise.pairs.find((pair) => pair.id === selectedMatchSign);
      setMatchFeedback(
        t('exercises.correctAnswer', {
          answer: correctPair?.label[settings.locale] ?? '',
        }),
      );
      triggerAnswerHaptic(false);
    }
    setSelectedMatchSign(null);
  }

  function renderPath() {
    const completed = progress.progress.completedLessonIds;
    const completedCount = completed.length;
    const streak = progress.progress.streak.current;

    return (
      <>
        <View style={styles.heading}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('path.backHome')}
            onPress={() => router.replace('/home')}
            style={styles.backButton}
          >
            <Text style={textStyle(14, theme.brand)}>{t('path.backHome')}</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[textStyle(28), styles.title]}>
            {t('path.title')}
          </Text>
          <Text style={textStyle(15, theme.textSecondary)}>{t('path.description')}</Text>
        </View>

        {card(
          <>
            <Text accessibilityRole="header" style={[textStyle(18), styles.cardTitle]}>
              {t('path.progressHeading')}
            </Text>
            <View style={styles.statRow}>
              <Text style={textStyle(14, theme.textSecondary)}>
                {t('path.lessonProgress')}
              </Text>
              <Text style={[textStyle(14), styles.statValue]}>
                {completedCount}/{atlasCurriculum.lessons.length}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={textStyle(14, theme.textSecondary)}>
                {t('path.level', { level: progress.progress.level })}
              </Text>
              <Text style={[textStyle(14), styles.statValue]}>
                {t('path.xp', { xp: progress.progress.xp })}
              </Text>
            </View>
            <Text style={textStyle(14, theme.textSecondary)}>
              {t('path.streak', { days: streak })}
            </Text>
          </>,
        )}

        {progress.error !== null && (
          <>
            <Text accessibilityRole="alert" style={textStyle(14, theme.danger)}>
              {t(
                progress.error === 'save'
                  ? 'common.progressSaveError'
                  : 'common.progressLoadError',
              )}
            </Text>
            {button(t('common.retry'), atlasProgressActions.retryStorage, {
              secondary: true,
            })}
          </>
        )}
        {!connection.online && (
          <Text accessibilityRole="alert" style={textStyle(14, theme.textSecondary)}>
            {t('common.offline')}
          </Text>
        )}
        {offlineAvailabilityError && (
          <>
            <Text accessibilityRole="alert" style={textStyle(14, theme.danger)}>
              {t('cache.loadError')}
            </Text>
            {button(t('common.retry'), () => {
              setOfflineAvailabilityError(false);
              setAvailabilityRefreshToken((value) => value + 1);
            }, { secondary: true })}
          </>
        )}
        {atlasCurriculum.lessons.length === 0 &&
          card(
            <>
              <Text accessibilityRole="alert" style={textStyle(15, theme.textSecondary)}>
                {t('path.empty')}
              </Text>
              {button(t('path.backHome'), () => router.replace('/home'), {
                secondary: true,
              })}
            </>,
          )}
        <AccessibilityPanel theme={theme} />

        {atlasCurriculum.tracks.map((track) => {
          const trackLessons = track.lessonIds
            .map((id) => atlasCurriculum.lessons.find((item) => item.id === id))
            .filter((item): item is AtlasLesson => item !== undefined);
          return (
            <View key={track.id} style={styles.track}>
              <Text accessibilityRole="header" style={[textStyle(21), styles.trackTitle]}>
                {track.title[settings.locale]}
              </Text>
              <Text style={textStyle(14, theme.textSecondary)}>
                {track.description[settings.locale]}
              </Text>
              {trackLessons.map((trackLesson) => {
                const unlocked = isLessonUnlocked(
                  atlasCurriculum,
                  progress.progress,
                  trackLesson,
                );
                const isCompleted = completed.includes(trackLesson.id);
                const isCurrent = session?.lessonId === trackLesson.id;
                const state = !unlocked
                  ? t('path.state.locked')
                  : isCompleted
                    ? t('path.state.completed')
                    : isCurrent
                      ? t('path.state.inProgress')
                      : t('path.state.available');
                const action = isCurrent
                  ? t('path.continue')
                  : isCompleted
                    ? t('path.replay')
                    : t('path.start');
                const unavailableOffline =
                  !connection.online && offlinePlayable[trackLesson.id] !== true;
                return (
                  <View key={trackLesson.id} style={styles.lessonBlock}>
                    {card(
                      <>
                        <View style={styles.statRow}>
                          <Text
                            accessibilityRole="header"
                            style={[textStyle(17), styles.cardTitle, styles.flex]}
                          >
                            {trackLesson.title[settings.locale]}
                          </Text>
                          <Text style={textStyle(12, theme.textSecondary)}>{state}</Text>
                        </View>
                        <Text style={textStyle(13, theme.textSecondary)}>
                          {t('path.lessonMeta', {
                            signs: trackLesson.signIds.length,
                            exercises: trackLesson.exerciseIds.length,
                          })}
                        </Text>
                        {!unlocked && (
                          <Text style={textStyle(13, theme.textSecondary)}>
                            {t('path.lockedHint')}
                          </Text>
                        )}
                        {unavailableOffline && (
                          <Text style={textStyle(13, theme.textSecondary)}>
                            {t('cache.notAvailable')}
                          </Text>
                        )}
                        {button(
                          action,
                          () => beginLesson(trackLesson),
                          { disabled: !unlocked || unavailableOffline },
                        )}
                        <OfflineCacheCard
                          lessonId={trackLesson.id}
                          theme={theme}
                          showClearAll={trackLesson.id === atlasCurriculum.lessons[0]?.id}
                        />
                      </>,
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}

      </>
    );
  }

  function renderStudy(activeLesson: AtlasLesson) {
    const signId = activeLesson.signIds[session?.studyIndex ?? 0];
    const sign = atlasCurriculum.signs.find((item) => item.id === signId);
    if (sign === undefined || session === null) return null;
    const revealed = session.revealedSignIds.includes(sign.id);
    const studyButtonLabel =
      session.studyIndex + 1 < activeLesson.signIds.length
        ? t('lesson.nextSign')
        : t('lesson.startExercises');

    return (
      <>
        {card(
          <>
            <Text accessibilityRole="header" style={[textStyle(22), styles.cardTitle]}>
              {activeLesson.title[settings.locale]}
            </Text>
            <Text style={textStyle(14, theme.textSecondary)}>
              {t('lesson.signPosition', {
                current: session.studyIndex + 1,
                total: activeLesson.signIds.length,
              })}
            </Text>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={textStyle(19)}
            >
              {sign.translations[settings.locale]}
            </Text>
            {!revealed ? (
              button(t('lesson.study'), () => atlasProgressActions.revealSign(sign.id))
            ) : (
              <>
                <SignMedia
                  sign={sign}
                  learnerLevel={progress.progress.level}
                  theme={theme}
                />
                {!sign.validatedBySigner && (
                  <Text style={textStyle(13, theme.textSecondary)}>
                    {t('lesson.draftGesturePending')}
                  </Text>
                )}
              </>
            )}
            {revealed &&
              button(studyButtonLabel, () => {
                setSelectedMatchSign(null);
                setMatchedIds([]);
                setMatchHadError(false);
                setMatchFeedback(null);
                setMatchRetryCorrect(null);
                setRetryingExerciseId(null);
                setRetryAttempt(null);
                atlasProgressActions.advanceStudy(activeLesson);
              })}
          </>,
        )}
        <OfflineCacheCard lessonId={activeLesson.id} theme={theme} />
      </>
    );
  }

  function continueExercise(activeLesson: AtlasLesson) {
    atlasProgressActions.advanceExercise(activeLesson);
    setSelectedMatchSign(null);
    setMatchedIds([]);
    setMatchHadError(false);
    setMatchFeedback(null);
    setMatchRetryCorrect(null);
    setRetryingExerciseId(null);
    setRetryAttempt(null);
  }

  function renderSyncStatus() {
    const showPending =
      progress.syncPendingCount > 0 || progress.syncStorageError;
    const showRejected = progress.syncRejectedCount > 0;
    if (!settings.locale || (!showPending && !showRejected)) return null;
    return (
      <View
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={[
          styles.syncStatus,
          { backgroundColor: theme.backgroundSelected },
        ]}
      >
        {showPending && (
          <Text style={textStyle(13, theme.textSecondary)}>
            {t('sync.notSynced')}
          </Text>
        )}
        {showRejected && (
          <Text style={textStyle(13, theme.textSecondary)}>
            {t('sync.rejected')}
          </Text>
        )}
      </View>
    );
  }

  function renderChoiceExercise(exercise: ChoiceExercise) {
    const storedAnswer = session?.answers.find(
      (answer) => answer.exerciseId === exercise.id,
    );
    const activeRetry =
      retryAttempt?.exerciseId === exercise.id ? retryAttempt : undefined;
    const retrying = retryingExerciseId === exercise.id;
    const feedbackCorrect = activeRetry?.correct ?? storedAnswer?.correct;
    const selectedChoiceId = activeRetry?.choiceId ?? storedAnswer?.choiceId;
    const selectedChoice = selectedChoiceId
      ? exercise.choices.find((choice) => choice.id === selectedChoiceId)
      : undefined;
    const choicesDisabled =
      storedAnswer !== undefined && (!retrying || activeRetry?.correct === true);
    const targetSign = atlasCurriculum.signs.find(
      (item) => item.id === exercise.signId,
    );
    const isWordToSign = exercise.type === 'word-to-sign';
    const options = exercise.choices;

    return (
      <>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={textStyle(14, theme.textSecondary)}
        >
          {exercise.prompt[settings.locale]}
        </Text>
        {isWordToSign ? (
          <View style={styles.options}>
            {options.map((choice) => {
              const choiceSign = atlasCurriculum.signs.find(
                (item) => item.id === choice.signId,
              );
              return (
                <View
                  key={choice.id}
                  style={[
                    styles.choiceCard,
                    { borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                >
                  {choiceSign && (
                    <SignMedia
                      sign={choiceSign}
                      learnerLevel={progress.progress.level}
                      theme={theme}
                    />
                  )}
                  {choiceButton(exercise, choice, selectedChoice, choicesDisabled)}
                </View>
              );
            })}
          </View>
        ) : (
          <>
            {targetSign && (
              <SignMedia
                sign={targetSign}
                learnerLevel={progress.progress.level}
                theme={theme}
              />
            )}
            <View style={styles.options}>
              {options.map((choice) =>
                choiceButton(exercise, choice, selectedChoice, choicesDisabled),
              )}
            </View>
          </>
        )}
        {storedAnswer && feedbackCorrect !== undefined && (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.feedback,
              { backgroundColor: feedbackCorrect ? theme.brandSoft : theme.background },
            ]}
          >
            <Text
              accessibilityRole="text"
              style={textStyle(15, feedbackCorrect ? theme.success : theme.danger)}
            >
              {t(feedbackCorrect ? 'exercises.correct' : 'exercises.incorrect')}
            </Text>
            {!feedbackCorrect && (
              <Text style={textStyle(14, theme.textSecondary)}>
                {t('exercises.correctAnswer', {
                  answer:
                    exercise.choices.find(
                      (choice) => choice.id === exercise.correctChoiceId,
                    )?.label[settings.locale] ?? '',
                })}
              </Text>
            )}
          </View>
        )}
        {storedAnswer && !storedAnswer.correct && !retrying &&
          button(t('exercises.retry'), () => {
            setRetryingExerciseId(exercise.id);
            setRetryAttempt(null);
          }, { secondary: true })}
        {storedAnswer && feedbackCorrect &&
          button(t('exercises.continue'), () => {
            if (lesson) continueExercise(lesson);
          })}
      </>
    );
  }

  function choiceButton(
    exercise: ChoiceExercise,
    choice: ChoiceExercise['choices'][number],
    selectedChoice: ChoiceExercise['choices'][number] | undefined,
    disabled: boolean,
  ) {
    const selected = choice.id === selectedChoice?.id;
    return (
      <Pressable
        key={choice.id}
        accessibilityRole="button"
        accessibilityLabel={choice.label[settings.locale]}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={() => answerChoice(exercise, choice.id)}
        style={[
          styles.choiceButton,
          {
            backgroundColor: selected
              ? theme.brandSoft
              : theme.background,
            borderColor: selected ? theme.brand : theme.border,
          },
        ]}
      >
        <Text style={textStyle(15)}>{choice.label[settings.locale]}</Text>
      </Pressable>
    );
  }

  function renderMatchExercise(exercise: AtlasMatchPairsExercise) {
    const storedAnswer = session?.answers.find(
      (answer) => answer.exerciseId === exercise.id,
    );
    const complete = matchedIds.length === exercise.pairs.length;
    const retrying = retryingExerciseId === exercise.id;
    const canContinue =
      storedAnswer?.correct === true || matchRetryCorrect === true;
    const matchingDisabled =
      (storedAnswer !== undefined && !retrying) || matchRetryCorrect === true;
    return (
      <>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={textStyle(14, theme.textSecondary)}
        >
          {exercise.prompt[settings.locale]}
        </Text>
        <Text style={textStyle(13, theme.textSecondary)}>
          {t('exercises.matchSignsLegend')}
        </Text>
        <View style={styles.options}>
          {exercise.pairs.map((pair) => {
            const sign = atlasCurriculum.signs.find(
              (item) => item.media.src === pair.media.src,
            );
            const matched = matchedIds.includes(pair.id);
            return (
              <View
                key={pair.id}
                style={[
                  styles.choiceCard,
                  { borderColor: theme.border, backgroundColor: theme.background },
                ]}
              >
                {sign ? (
                  <SignMedia
                    sign={sign}
                    learnerLevel={progress.progress.level}
                    theme={theme}
                  />
                ) : (
                  <Text style={textStyle(13, theme.textSecondary)}>
                    {pair.media.alt[settings.locale]}
                  </Text>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={pair.media.alt[settings.locale]}
                  accessibilityState={{
                    selected: selectedMatchSign === pair.id,
                    disabled: matched || matchingDisabled,
                  }}
                  disabled={matched || matchingDisabled}
                  onPress={() => {
                    setSelectedMatchSign(pair.id);
                    setMatchFeedback(null);
                  }}
                  style={[
                    styles.choiceButton,
                    {
                      backgroundColor: matched ? theme.brandSoft : theme.background,
                      borderColor:
                        selectedMatchSign === pair.id ? theme.brand : theme.border,
                    },
                  ]}
                >
                  <Text style={textStyle(14)}>
                    {matched
                      ? pair.label[settings.locale]
                      : t('exercises.matchSignSelect')}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
        <Text style={textStyle(13, theme.textSecondary)}>
          {t('exercises.matchWordsLegend')}
        </Text>
        <View style={styles.options}>
          {exercise.pairs.map((pair) => (
            <Pressable
              key={pair.id}
              accessibilityRole="button"
              accessibilityLabel={pair.label[settings.locale]}
              accessibilityState={{
                selected: matchedIds.includes(pair.id),
                disabled: matchedIds.includes(pair.id) || selectedMatchSign === null,
              }}
              disabled={
                matchedIds.includes(pair.id) ||
                selectedMatchSign === null ||
                matchingDisabled
              }
              onPress={() => selectMatchWord(exercise, pair.id)}
              style={[
                styles.choiceButton,
                {
                  backgroundColor: matchedIds.includes(pair.id)
                    ? theme.brandSoft
                    : theme.background,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={textStyle(15)}>{pair.label[settings.locale]}</Text>
            </Pressable>
          ))}
        </View>
        <Text accessibilityLiveRegion="polite" style={textStyle(14, theme.textSecondary)}>
          {t('exercises.matchStatus', {
            count: matchedIds.length,
            total: exercise.pairs.length,
          })}
        </Text>
        {matchFeedback && (
          <Text
            accessibilityRole="text"
            accessibilityLiveRegion="polite"
            style={textStyle(
              14,
              matchFeedback === t('exercises.correct') || canContinue
                ? theme.success
                : theme.danger,
            )}
          >
            {matchFeedback}
          </Text>
        )}
        {storedAnswer && !storedAnswer.correct && !retrying && (
          button(t('exercises.retry'), () => {
            setRetryingExerciseId(exercise.id);
            setMatchedIds([]);
            setMatchHadError(false);
            setMatchFeedback(null);
            setMatchRetryCorrect(null);
          }, { secondary: true })
        )}
        {storedAnswer && retrying && complete && matchRetryCorrect === false && (
          button(t('exercises.retry'), () => {
            setMatchedIds([]);
            setMatchHadError(false);
            setMatchFeedback(null);
            setMatchRetryCorrect(null);
          }, { secondary: true })
        )}
        {canContinue &&
          button(t('exercises.continue'), () => {
            if (lesson) continueExercise(lesson);
          })}
      </>
    );
  }

  function renderExercise(activeLesson: AtlasLesson, exercise: AtlasExercise) {
    return card(
      <>
        <Text accessibilityRole="header" style={[textStyle(21), styles.cardTitle]}>
          {t('exercises.heading')}
        </Text>
        <Text style={textStyle(13, theme.textSecondary)}>
          {t('exercises.position', {
            current: (session?.exerciseIndex ?? 0) + 1,
            total: activeLesson.exerciseIds.length,
          })}
        </Text>
        {exercise.type === 'match-pairs'
          ? renderMatchExercise(exercise)
          : renderChoiceExercise(exercise)}
      </>,
    );
  }

  function renderSummary(activeLesson: AtlasLesson) {
    const completion = progress.lastCompletion;
    return card(
      <>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={[textStyle(25), styles.cardTitle]}
        >
          {t('summary.title')}
        </Text>
        {completion && (
          <>
            <Text style={textStyle(16)}>
              {t('summary.score', {
                correct: completion.correct,
                total: completion.total,
              })}
            </Text>
            <Text style={textStyle(18, theme.brand)}>
              {t('summary.xp', { xp: completion.xpGained })}
            </Text>
            <Text style={textStyle(15, theme.textSecondary)}>
              {t('summary.level', { level: completion.level })}
            </Text>
            <Text style={textStyle(15, theme.textSecondary)}>
              {t('summary.streak', { days: completion.streakDays })}
            </Text>
          </>
        )}
        {button(t('summary.backToPath'), goToPath)}
        {button(t('summary.replay'), () => beginLesson(activeLesson), {
          secondary: true,
        })}
      </>,
    );
  }

  if (!progress.ready || !settings.locale || !fontsLoaded) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
        <View style={styles.loading}>
          <Text style={textStyle(15, theme.textSecondary)}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!lesson || !session) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          {renderSyncStatus()}
          {renderPath()}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {renderSyncStatus()}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('lesson.back')}
          onPress={goToPath}
          style={styles.backButton}
        >
          <Text style={textStyle(14, theme.brand)}>{t('lesson.back')}</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[textStyle(26), styles.title]}>
          {lesson.title[settings.locale]}
        </Text>
        {!connection.online && (
          <Text accessibilityRole="alert" style={textStyle(14, theme.textSecondary)}>
            {t('common.offline')}
          </Text>
        )}
        {progress.error !== null && (
          <>
            <Text accessibilityRole="alert" style={textStyle(14, theme.danger)}>
              {t(
                progress.error === 'save'
                  ? 'common.progressSaveError'
                  : 'common.progressLoadError',
              )}
            </Text>
            {button(t('common.retry'), atlasProgressActions.retryStorage, {
              secondary: true,
            })}
          </>
        )}
        <AccessibilityPanel theme={theme} />
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 0,
            max: lessonStepCount,
            now: currentLessonStep,
          }}
          style={[styles.progressTrack, { backgroundColor: theme.backgroundSelected }]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: theme.brand,
                width: `${(currentLessonStep / lessonStepCount) * 100}%`,
              },
            ]}
          />
        </View>
        {session.phase === 'study' && renderStudy(lesson)}
        {session.phase === 'exercises' &&
          currentExercise &&
          renderExercise(lesson, currentExercise)}
        {session.phase === 'summary' && renderSummary(lesson)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40, gap: 18 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  syncStatus: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  heading: { gap: 10 },
  title: { fontWeight: '700' },
  backButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  cardTitle: { fontWeight: '700' },
  track: { gap: 12 },
  trackTitle: { fontWeight: '700' },
  lessonBlock: { marginBottom: 4 },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  statValue: { fontWeight: '700' },
  flex: { flex: 1 },
  button: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: { height: 8, borderRadius: 8, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 8 },
  options: { gap: 10 },
  choiceCard: { borderWidth: 1, borderRadius: 16, padding: 10, gap: 10 },
  choiceButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedback: { borderRadius: 14, padding: 12, gap: 6 },
});
