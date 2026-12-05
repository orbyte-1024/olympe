"use client";

import type {
  AtlasExercise,
  AtlasLocale,
  AtlasLesson,
  AtlasMatchPairsExercise,
  SignItem,
  UserAtlasProgress,
} from "@olympe/contracts";
import {
  atlasCurriculum,
  getLearningAids,
  lessonState,
  sessionScore,
  type LessonSession,
} from "@olympe/atlas";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { SignMedia } from "@/components/atlas/sign-media";
import { useAtlasProgress } from "@/lib/atlas-progress";

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex]!, result[index]!];
  }
  return result;
}

function signById(signId: string): SignItem | undefined {
  return atlasCurriculum.signs.find((sign) => sign.id === signId);
}

function OfflineNotice() {
  const t = useTranslations("atlas.common");
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const updateStatus = () => setOnline(navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  return online ? null : (
    <p
      role="status"
      className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-card-foreground"
    >
      {t("offline")}
    </p>
  );
}

export function AtlasLearningPage() {
  const locale = useLocale();
  const progress = useAtlasProgress((state) => state.progress);
  const session = useAtlasProgress((state) => state.session);
  const startLesson = useAtlasProgress((state) => state.startLesson);
  const leaveLesson = useAtlasProgress((state) => state.leaveLesson);
  const lesson = atlasCurriculum.lessons.find(
    (item) => item.id === session?.lessonId,
  );
  const focusedHeading = useRef<HTMLHeadingElement>(null);
  const sessionPhase = session?.phase;
  const studyIndex = session?.studyIndex;
  const exerciseIndex = session?.exerciseIndex;

  useEffect(() => {
    if (session !== null && lesson === undefined) {
      leaveLesson();
    }
  }, [leaveLesson, lesson, session]);

  useEffect(() => {
    if (sessionPhase !== undefined && lesson !== undefined) {
      focusedHeading.current?.focus();
    }
  }, [exerciseIndex, lesson, sessionPhase, studyIndex]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      {session !== null && lesson !== undefined ? (
        <LessonPlayer
          focusedHeading={focusedHeading}
          lesson={lesson}
          locale={locale}
          progress={progress}
          session={session}
        />
      ) : (
        <LearningPath
          locale={locale}
          onStartLesson={startLesson}
          progress={progress}
        />
      )}
    </main>
  );
}

function LearningPath({
  locale,
  onStartLesson,
  progress,
}: {
  locale: AtlasLocale;
  onStartLesson(lessonId: string): void;
  progress: UserAtlasProgress;
}) {
  const t = useTranslations("atlas");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">{t("path.title")}</h1>
        <p className="max-w-2xl text-muted-foreground">{t("path.description")}</p>
      </header>

      <OfflineNotice />

      <section
        aria-labelledby="atlas-progress-heading"
        className="rounded-2xl border border-border bg-card p-5 text-card-foreground"
      >
        <h2 id="atlas-progress-heading" className="text-lg font-semibold">
          {t("path.progressHeading")}
        </h2>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <span>{t("path.level", { level: progress.level })}</span>
          <span>{t("path.xp", { xp: progress.xp })}</span>
          <span>{t("path.streak", { days: progress.streak.current })}</span>
        </div>
      </section>

      <p className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
        {t("path.draftNotice")}
      </p>

      <section aria-label={t("path.modulesLabel")} className="space-y-6">
        {atlasCurriculum.tracks.map((track) => (
          <article
            key={track.id}
            className="rounded-2xl border border-border bg-card p-5 text-card-foreground"
          >
            <header className="mb-4 space-y-1">
              <h2 className="text-xl font-semibold">{track.title[locale]}</h2>
              <p className="text-sm text-muted-foreground">
                {track.description[locale]}
              </p>
            </header>
            <ol className="space-y-3">
              {track.lessonIds.map((lessonId) => {
                const trackLesson = atlasCurriculum.lessons.find(
                  (item) => item.id === lessonId,
                );
                if (trackLesson === undefined) return null;

                const state = lessonState(
                  atlasCurriculum,
                  progress,
                  trackLesson,
                );
                const stateKey =
                  state === "in-progress" ? "inProgress" : state;
                const stateLabel = t(`path.state.${stateKey}`);
                const actionLabel =
                  state === "completed"
                    ? t("path.replay")
                    : state === "in-progress"
                      ? t("path.continue")
                      : t("path.start");

                return (
                  <li
                    key={trackLesson.id}
                    className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <h3 className="font-medium">{trackLesson.title[locale]}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t("path.lessonMeta", {
                          signs: trackLesson.signIds.length,
                          exercises: trackLesson.exerciseIds.length,
                        })}
                      </p>
                      <p className="text-sm" aria-label={stateLabel}>
                        {stateLabel}
                      </p>
                      {state === "locked" && (
                        <p className="text-sm text-muted-foreground">
                          {t("path.lockedHint")}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={state === "locked"}
                      aria-label={`${trackLesson.title[locale]}: ${actionLabel}`}
                      onClick={() => onStartLesson(trackLesson.id)}
                      className="min-h-11 rounded-xl border border-border bg-background px-5 py-2 font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionLabel}
                    </button>
                  </li>
                );
              })}
            </ol>
          </article>
        ))}
      </section>
    </div>
  );
}

function LessonPlayer({
  focusedHeading,
  lesson,
  locale,
  progress,
  session,
}: {
  focusedHeading: RefObject<HTMLHeadingElement | null>;
  lesson: AtlasLesson;
  locale: AtlasLocale;
  progress: UserAtlasProgress;
  session: LessonSession;
}) {
  const t = useTranslations("atlas");
  const advanceStudy = useAtlasProgress((state) => state.advanceStudy);
  const advanceExercise = useAtlasProgress((state) => state.advanceExercise);
  const leaveLesson = useAtlasProgress((state) => state.leaveLesson);
  const revealSign = useAtlasProgress((state) => state.revealSign);
  const sign = signById(lesson.signIds[session.studyIndex] ?? "");
  const exerciseId = lesson.exerciseIds[session.exerciseIndex];
  const exercise = atlasCurriculum.exercises.find(
    (item) => item.id === exerciseId,
  );
  const position =
    session.phase === "study"
      ? session.studyIndex
      : lesson.signIds.length + session.exerciseIndex;
  const totalSteps = lesson.signIds.length + lesson.exerciseIds.length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <OfflineNotice />
      <button
        type="button"
        onClick={leaveLesson}
        className="min-h-11 w-fit rounded-xl px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {t("lesson.back")}
      </button>

      <header className="space-y-3">
        <h1
          ref={focusedHeading}
          tabIndex={-1}
          className="text-3xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
        >
          {lesson.title[locale]}
        </h1>
        <div
          role="progressbar"
          aria-label={t("lesson.progressLabel")}
          aria-valuemin={0}
          aria-valuemax={totalSteps}
          aria-valuenow={position}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full bg-brand"
            style={{ width: `${(position / totalSteps) * 100}%` }}
          />
        </div>
      </header>

      {session.phase === "study" && sign !== undefined && (
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-7">
          <p className="text-sm text-muted-foreground">
            {t("lesson.signPosition", {
              current: session.studyIndex + 1,
              total: lesson.signIds.length,
            })}
          </p>
          <h2 className="text-2xl font-semibold">{sign.translations[locale]}</h2>
          {session.revealedSignIds.includes(sign.id) ? (
            <div className="space-y-4">
              {!sign.validatedBySigner && (
                <span className="inline-flex rounded-full border border-border px-3 py-1 text-xs font-medium">
                  {t("lesson.draftBadge")}
                </span>
              )}
              <SignMedia
                key={sign.id}
                media={sign.media}
                word={sign.translations[locale]}
                showCaptions={sign.validatedBySigner}
                learningAids={
                  sign.validatedBySigner
                    ? getLearningAids(sign, progress.level)
                    : undefined
                }
              />
              {sign.validatedBySigner ? (
                <div>
                  <h3 className="font-medium">{t("lesson.gestureTitle")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {sign.gestureDescription[locale]}
                  </p>
                </div>
              ) : (
                <p role="status" className="text-sm text-muted-foreground">
                  {t("lesson.draftGesturePending")}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => revealSign(sign.id)}
              className="min-h-11 rounded-xl bg-brand px-5 py-2 font-semibold text-brand-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("lesson.study")}
            </button>
          )}
          <button
            type="button"
            disabled={!session.revealedSignIds.includes(sign.id)}
            onClick={() => advanceStudy(lesson)}
            className="min-h-11 rounded-xl border border-border px-5 py-2 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {session.studyIndex + 1 < lesson.signIds.length
              ? t("lesson.nextSign")
              : t("lesson.startExercises")}
          </button>
        </section>
      )}

      {session.phase === "exercises" &&
        exercise !== undefined &&
        (exercise.type === "match-pairs" ? (
          <MatchPairsExercise
            exercise={exercise}
            isLast={session.exerciseIndex + 1 === lesson.exerciseIds.length}
            locale={locale}
            session={session}
            totalExercises={lesson.exerciseIds.length}
            onContinue={() => advanceExercise(atlasCurriculum, lesson)}
          />
        ) : (
          <ChoiceExercise
            exercise={exercise}
            isLast={session.exerciseIndex + 1 === lesson.exerciseIds.length}
            locale={locale}
            session={session}
            totalExercises={lesson.exerciseIds.length}
            onContinue={() => advanceExercise(atlasCurriculum, lesson)}
          />
        ))}

      {session.phase === "summary" && (
        <LessonSummary lesson={lesson} locale={locale} session={session} />
      )}
    </div>
  );
}

function ChoiceExercise({
  exercise,
  isLast,
  locale,
  onContinue,
  session,
  totalExercises,
}: {
  exercise: Exclude<AtlasExercise, AtlasMatchPairsExercise>;
  isLast: boolean;
  locale: AtlasLocale;
  onContinue(): void;
  session: LessonSession;
  totalExercises: number;
}) {
  const t = useTranslations("atlas");
  const recordAnswer = useAtlasProgress((state) => state.answerExercise);
  const choices = useMemo(() => shuffled(exercise.choices), [exercise.choices]);
  const [manualAnswer, setManualAnswer] = useState<{
    choiceId: string;
    correct: boolean;
  } | null>(null);
  const [retrying, setRetrying] = useState(false);
  const storedAnswer = session.answers.find(
    (answer) => answer.exerciseId === exercise.id,
  );
  const answer = manualAnswer ?? (retrying ? null : storedAnswer ?? null);
  const correctChoice = exercise.choices.find(
    (choice) => choice.id === exercise.correctChoiceId,
  );
  const targetSign = signById(exercise.signId);

  if (correctChoice === undefined || targetSign === undefined) {
    return <p>{t("path.empty")}</p>;
  }

  function choose(choiceId: string) {
    const correct = choiceId === exercise.correctChoiceId;
    recordAnswer(exercise.id, choiceId, correct);
    setManualAnswer({ choiceId, correct });
    setRetrying(false);
  }

  const correctAnswer = correctChoice.label[locale];

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-7">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {t("exercises.position", {
            current: session.exerciseIndex + 1,
            total: totalExercises,
          })}
        </p>
        <h2 className="text-xl font-semibold">{t("exercises.heading")}</h2>
        <p>{exercise.prompt[locale]}</p>
        <p className="text-sm text-muted-foreground">{t("exercises.chooseHint")}</p>
      </header>

      {exercise.type === "word-to-sign" ? (
        <p className="rounded-xl border border-border p-4">
          <span className="font-medium">{t("lesson.wordLabel")}: </span>
          {targetSign.translations[locale]}
        </p>
      ) : (
        <div className="space-y-3">
          <SignMedia
            media={targetSign.media}
            word={targetSign.translations[locale]}
            showCaptions={targetSign.validatedBySigner}
          />
          {!targetSign.validatedBySigner && (
            <p className="text-sm text-muted-foreground">{t("path.draftNotice")}</p>
          )}
        </div>
      )}

      <div role="group" aria-label={exercise.prompt[locale]} className="grid gap-3">
        {choices.map((choice) => {
          const choiceSign =
            exercise.type === "word-to-sign" && choice.signId !== undefined
              ? signById(choice.signId)
              : undefined;
          const label =
            choiceSign === undefined ? (
              choice.label[locale]
            ) : (
              <span className="flex items-center gap-3 text-left">
                <SignMedia
                  compact
                  media={choiceSign.media}
                  word={choiceSign.translations[locale]}
                  showCaptions={choiceSign.validatedBySigner}
                />
                <span>{choice.label[locale]}</span>
              </span>
            );
          return (
            <button
              key={choice.id}
              type="button"
              aria-pressed={answer?.choiceId === choice.id}
              disabled={answer !== null}
              onClick={() => choose(choice.id)}
              className="min-h-12 rounded-xl border border-border px-4 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default"
            >
              {label}
            </button>
          );
        })}
      </div>

      {answer !== null && (
        <div role="status" aria-live="polite" className="space-y-3">
          <p className="font-semibold">
            {answer.correct
              ? t("exercises.correct")
              : t("exercises.incorrect")}
          </p>
          {!answer.correct && (
            <p>{t("exercises.correctAnswer", { answer: correctAnswer })}</p>
          )}
          {!answer.correct && (
            <button
              type="button"
              onClick={() => {
                setRetrying(true);
                setManualAnswer(null);
              }}
              className="min-h-11 rounded-xl border border-border px-4 py-2 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("exercises.retry")}
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="min-h-11 rounded-xl bg-brand px-5 py-2 font-semibold text-brand-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {isLast ? t("exercises.finish") : t("exercises.continue")}
          </button>
        </div>
      )}
    </section>
  );
}

function MatchPairsExercise({
  exercise,
  isLast,
  locale,
  onContinue,
  session,
  totalExercises,
}: {
  exercise: AtlasMatchPairsExercise;
  isLast: boolean;
  locale: AtlasLocale;
  onContinue(): void;
  session: LessonSession;
  totalExercises: number;
}) {
  const t = useTranslations("atlas");
  const recordAnswer = useAtlasProgress((state) => state.answerExercise);
  const signs = useMemo(() => shuffled(exercise.pairs), [exercise.pairs]);
  const words = useMemo(() => shuffled(exercise.pairs), [exercise.pairs]);
  const [selectedSignId, setSelectedSignId] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [attemptResult, setAttemptResult] = useState<boolean | null>(null);
  const [retrying, setRetrying] = useState(false);
  const storedAnswer = session.answers.find(
    (answer) => answer.exerciseId === exercise.id,
  );
  const feedback =
    attemptResult ?? (retrying ? null : storedAnswer?.correct ?? null);

  function selectWord(wordId: string) {
    if (selectedSignId === null || feedback !== null) return;
    const nextMatches = { ...matches, [selectedSignId]: wordId };
    setMatches(nextMatches);
    setSelectedSignId(null);
    if (Object.keys(nextMatches).length === exercise.pairs.length) {
      const correct = exercise.pairs.every(
        (pair) => nextMatches[pair.id] === pair.id,
      );
      recordAnswer(exercise.id, JSON.stringify(nextMatches), correct);
      setAttemptResult(correct);
      setRetrying(false);
    }
  }

  const matchedCount = Object.keys(matches).length;
  const corrections = exercise.pairs
    .map((pair) =>
      t("media.placeholderFor", { word: pair.label[locale] }),
    )
    .join("; ");

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-7">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {t("exercises.position", {
            current: session.exerciseIndex + 1,
            total: totalExercises,
          })}
        </p>
        <h2 className="text-xl font-semibold">{t("exercises.heading")}</h2>
        <p>{exercise.prompt[locale]}</p>
        <p className="text-sm text-muted-foreground">
          {t("exercises.matchStatus", {
            count: matchedCount,
            total: exercise.pairs.length,
          })}
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <fieldset className="space-y-3">
          <legend className="mb-2 font-medium">
            {t("exercises.matchSignsLegend")}
          </legend>
          {signs.map((pair) => (
            <button
              key={pair.id}
              type="button"
              aria-label={t("media.placeholderFor", {
                word: pair.label[locale],
              })}
              aria-pressed={selectedSignId === pair.id}
              disabled={
                feedback !== null ||
                Object.hasOwn(matches, pair.id)
              }
              onClick={() => setSelectedSignId(pair.id)}
              className="w-full rounded-xl border border-border p-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              <SignMedia compact media={pair.media} showCaptions={false} />
            </button>
          ))}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 font-medium">
            {t("exercises.matchWordsLegend")}
          </legend>
          {words.map((pair) => {
            const used = Object.values(matches).includes(pair.id);
            return (
              <button
                key={pair.id}
                type="button"
                aria-pressed={selectedSignId !== null && matches[selectedSignId] === pair.id}
                disabled={feedback !== null || used || selectedSignId === null}
                onClick={() => selectWord(pair.id)}
                className="min-h-12 w-full rounded-xl border border-border px-4 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pair.label[locale]}
              </button>
            );
          })}
        </fieldset>
      </div>

      {feedback !== null && (
        <div role="status" aria-live="polite" className="space-y-3">
          <p className="font-semibold">
            {feedback ? t("exercises.correct") : t("exercises.incorrect")}
          </p>
          {!feedback && (
            <p>{t("exercises.correctAnswer", { answer: corrections })}</p>
          )}
          {!feedback && (
            <button
              type="button"
              onClick={() => {
                setMatches({});
                setAttemptResult(null);
                setRetrying(true);
              }}
              className="min-h-11 rounded-xl border border-border px-4 py-2 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("exercises.retry")}
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="min-h-11 rounded-xl bg-brand px-5 py-2 font-semibold text-brand-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {isLast ? t("exercises.finish") : t("exercises.continue")}
          </button>
        </div>
      )}
    </section>
  );
}

function LessonSummary({
  lesson,
  locale,
  session,
}: {
  lesson: AtlasLesson;
  locale: AtlasLocale;
  session: LessonSession;
}) {
  const t = useTranslations("atlas");
  const progress = useAtlasProgress((state) => state.progress);
  const completion = useAtlasProgress((state) => state.lastCompletion);
  const startLesson = useAtlasProgress((state) => state.startLesson);
  const leaveLesson = useAtlasProgress((state) => state.leaveLesson);
  const score = sessionScore(session);
  const signReviews = lesson.signIds.flatMap((signId) => {
    const sign = signById(signId);
    const review = progress.reviewQueue.find((item) => item.signId === signId);
    return sign === undefined || review === undefined
      ? []
      : [{ sign, review }];
  });
  const formattedDate = (day: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
    }).format(new Date(`${day}T12:00:00`));

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-7">
      <h2 tabIndex={-1} className="text-2xl font-semibold">
        {t("summary.title")}
      </h2>
      <p>{t("summary.score", { correct: score.correct, total: score.total })}</p>
      <p className="text-xl font-semibold">
        {t("summary.xp", { xp: completion?.xpGained ?? 0 })}
      </p>
      <div className="flex flex-wrap gap-4 text-sm">
        <span>{t("summary.level", { level: progress.level })}</span>
        <span>{t("summary.streak", { days: progress.streak.current })}</span>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold">{t("summary.reviewTitle")}</h3>
        {signReviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("summary.reviewEmpty")}</p>
        ) : (
          <ul className="list-inside list-disc space-y-1">
            {signReviews.map(({ sign, review }) => (
              <li key={sign.id}>
                {t("summary.reviewItem", {
                  word: sign.translations[locale],
                  due: formattedDate(review.dueAt),
                })}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={leaveLesson}
          className="min-h-11 rounded-xl border border-border px-5 py-2 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("summary.backToPath")}
        </button>
        <button
          type="button"
          onClick={() => startLesson(lesson.id)}
          className="min-h-11 rounded-xl bg-brand px-5 py-2 font-semibold text-brand-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("summary.replay")}
        </button>
      </div>
    </section>
  );
}
