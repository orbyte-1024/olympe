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
  malagasyDictionaryByLetter,
} from "@olympe/atlas";
import { Progress } from "@base-ui/react/progress";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CircleCheck,
  CircleX,
  Flame,
  LockKeyhole,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import { AccessibilitySettings } from "@/components/ui/AccessibilitySettings";
import { SignMedia } from "@/components/atlas/sign-media";
import { useAtlasProgress } from "@/lib/atlas-progress";
import { useReducedMotionPreference } from "@/lib/preferences";
import { cn } from "@/lib/utils";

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

function AtlasProgressBar({
  current,
  total,
  label,
  className,
}: {
  current: number;
  total: number;
  label: string;
  className?: string;
}) {
  const value = Math.min(current, total);
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <Progress.Root
      value={value}
      max={total}
      aria-label={label}
      aria-valuetext={`${value} / ${total}`}
      className={cn("w-full", className)}
    >
      <Progress.Track className="h-3 w-full overflow-hidden rounded-full bg-secondary">
        <Progress.Indicator
          className="block h-full rounded-full bg-brand"
          style={{ width: `${percentage}%` }}
        />
      </Progress.Track>
    </Progress.Root>
  );
}

function ProgressStat({
  icon: Icon,
  value,
}: {
  icon: LucideIcon;
  value: string;
}) {
  return (
    <div className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-background/75 px-4 py-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}

function LessonStepTransition({
  stepKey,
  reducedMotion,
  children,
}: {
  stepKey: string;
  reducedMotion: boolean;
  children: ReactNode;
}) {
  if (reducedMotion) {
    return <div data-atlas-motion="reduced">{children}</div>;
  }

  return (
    <motion.div
      key={stepKey}
      data-atlas-motion="slide"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function FeedbackTransition({
  reducedMotion,
  children,
}: {
  reducedMotion: boolean;
  children: ReactNode;
}) {
  if (reducedMotion) return <>{children}</>;

  return (
    <motion.div
      data-atlas-motion="feedback"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function AtlasFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("atlas");

  return (
    <main className="relative min-h-svh overflow-hidden bg-background text-foreground">
      {/* The landscape behind the whole app; fixed because Atlas pages scroll. */}
      <div aria-hidden="true" className="fixed inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero-bg.png')" }} />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[linear-gradient(180deg,rgba(17,24,31,0.3)_0%,rgba(17,24,31,0.08)_45%,rgba(17,24,31,0.2)_100%)]"
      />
      <div className="relative z-10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 pt-5 sm:px-6 sm:pt-7">
          <Link
            href="/"
            aria-label={t("path.backHome")}
            className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-1 text-sm font-medium text-foreground shadow-sm backdrop-blur transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span>Olympe</span>
          </Link>
          <AccessibilitySettings />
        </div>
        <OfflineNotice />
        {children}
      </div>
    </main>
  );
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
      className="mx-auto mt-4 flex max-w-5xl items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 text-sm text-card-foreground"
    >
      {t("offline")}
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="shrink-0 rounded-full border border-border px-3 py-1 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {t("retry")}
      </button>
    </p>
  );
}

function ProgressStorageNotice({ onRetry }: { onRetry(): void }) {
  const t = useTranslations("atlas");

  return (
    <div
      role="alert"
      className="mx-auto mt-4 flex max-w-5xl items-center justify-between gap-4 rounded-xl border border-destructive/40 bg-card px-4 py-3 text-sm text-card-foreground"
    >
      <span>{t("common.progressLoadError")}</span>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-full border border-border px-3 py-1 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {t("common.retry")}
      </button>
    </div>
  );
}

export function AtlasLearningPage() {
  const locale = useLocale();
  const tSync = useTranslations("atlasSync");
  const progress = useAtlasProgress((state) => state.progress);
  const session = useAtlasProgress((state) => state.session);
  const syncStatus = useAtlasProgress((state) => state.syncStatus);
  const hydrationError = useAtlasProgress((state) => state.hydrationError);
  const startLesson = useAtlasProgress((state) => state.startLesson);
  const leaveLesson = useAtlasProgress((state) => state.leaveLesson);
  const retryHydration = useAtlasProgress((state) => state.retryHydration);
  const reducedMotion = useReducedMotionPreference();
  const lesson = atlasCurriculum.lessons.find(
    (item) => item.id === session?.lessonId,
  );
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const feedbackFocus = useRef<HTMLDivElement>(null);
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
      stepHeading.current?.focus();
    }
  }, [exerciseIndex, lesson, sessionPhase, studyIndex]);

  return (
    <AtlasFrame>
      {(syncStatus.pendingCount > 0 ||
        syncStatus.rejectedCount > 0 ||
        syncStatus.storageError) && (
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="mx-auto mt-4 flex max-w-5xl flex-col gap-1 rounded-2xl border border-border bg-background/95 px-4 py-3 text-sm text-muted-foreground backdrop-blur-md"
        >
          {(syncStatus.pendingCount > 0 || syncStatus.storageError) && (
            <span>{tSync("notSynced")}</span>
          )}
          {syncStatus.rejectedCount > 0 && (
            <span>{tSync("rejected")}</span>
          )}
        </p>
      )}
      {hydrationError && <ProgressStorageNotice onRetry={retryHydration} />}
      {session !== null && lesson !== undefined ? (
        <LessonPlayer
          feedbackFocus={feedbackFocus}
          lesson={lesson}
          locale={locale}
          progress={progress}
          reducedMotion={reducedMotion}
          session={session}
          stepHeading={stepHeading}
        />
      ) : (
        <LearningPath
          locale={locale}
          onStartLesson={startLesson}
          progress={progress}
        />
      )}
    </AtlasFrame>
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
  const dictionaryGroups = useMemo(() => malagasyDictionaryByLetter(), []);
  const [expandedLetters, setExpandedLetters] = useState<Set<string>>(new Set());
  const completedLessons = atlasCurriculum.lessons.filter((item) =>
    progress.completedLessonIds.includes(item.id),
  ).length;
  const lessonCount = atlasCurriculum.lessons.length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-7 px-4 pb-16 pt-9 sm:gap-9 sm:px-6 sm:pt-12">
      <header className="max-w-3xl">
        <h1 className="font-serif text-4xl font-normal leading-tight tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.28)] sm:text-5xl">
          {t("path.title")}
        </h1>
      </header>

      <section
        aria-labelledby="atlas-progress-heading"
        className="rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-7"
      >
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">{t("path.description")}</p>
        <h2 id="atlas-progress-heading" className="mt-5 font-serif text-xl font-normal sm:text-2xl">
          {t("path.progressHeading")}
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <ProgressStat
            icon={Award}
            value={t("path.level", { level: progress.level })}
          />
          <ProgressStat
            icon={Sparkles}
            value={t("path.xp", { xp: progress.xp })}
          />
          <ProgressStat
            icon={Flame}
            value={t("path.streak", { days: progress.streak.current })}
          />
        </div>
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span id="atlas-path-progress-label" className="font-medium">
              {t("path.lessonProgress")}
            </span>
            <span aria-hidden="true" className="tabular-nums text-muted-foreground">
              {completedLessons}/{lessonCount}
            </span>
          </div>
          <AtlasProgressBar
            current={completedLessons}
            total={lessonCount}
            label={t("path.lessonProgress")}
          />
        </div>
      </section>

      <section aria-label={t("path.modulesLabel")} className="space-y-5">
        {atlasCurriculum.lessons.length === 0 && (
          <div
            role="status"
            className="rounded-2xl border border-dashed border-border bg-card/70 p-6 text-center"
          >
            <p className="text-muted-foreground">{t("path.empty")}</p>
            <Link
              href="/"
              className="mt-4 inline-flex min-h-11 items-center rounded-full border border-border px-5 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("path.backHome")}
            </Link>
          </div>
        )}
        {atlasCurriculum.lessons.length > 0 && (
          <>
          <div className="rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md space-y-8 sm:p-7">
            {atlasCurriculum.tracks.map((track, trackIndex) => (
              <article key={track.id} className="space-y-8">
                <header className="flex items-start gap-4 rounded-2xl bg-brand px-5 py-4 text-brand-foreground shadow-[0_4px_0_color-mix(in_oklab,var(--brand)_65%,black)]">
                  <BookOpen aria-hidden="true" className="mt-1 size-5 shrink-0" />
                  <div className="space-y-1">
                    <h2 className="font-serif text-xl font-normal sm:text-2xl">{track.title[locale]}</h2>
                    <p className="text-sm leading-relaxed sm:text-base">{track.description[locale]}</p>
                  </div>
                </header>
                <LessonRoadmap
                  lessons={track.lessonIds.flatMap((id) => atlasCurriculum.lessons.filter((item) => item.id === id))}
                  firstIndex={atlasCurriculum.tracks
                    .slice(0, trackIndex)
                    .reduce((count, previous) => count + previous.lessonIds.length, 0)}
                  locale={locale}
                  progress={progress}
                  onStartLesson={onStartLesson}
                />
              </article>
            ))}
          </div>
          <section
            aria-label="Dictionnaire malgache A-Z"
            className="rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-7"
          >
            <h2 className="font-serif text-xl font-normal sm:text-2xl">
              Dictionnaire malgache (A-Z)
            </h2>
            <div className="mt-5 space-y-3">
              {Object.entries(dictionaryGroups).map(([letter, signs]) => {
                const open = expandedLetters.has(letter);
                return (
                  <div key={letter} className="rounded-2xl border border-border bg-background/70 p-4">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`dictionary-group-${letter}`}
                      onClick={() =>
                        setExpandedLetters((current) => {
                          const next = new Set(current);
                          if (next.has(letter)) next.delete(letter);
                          else next.add(letter);
                          return next;
                        })
                      }
                      className="flex min-h-11 w-full items-center justify-between rounded-xl text-left font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span>{letter}</span>
                      <span className="text-sm text-muted-foreground">{signs.length}</span>
                    </button>
                    {open && (
                      <div
                        id={`dictionary-group-${letter}`}
                        className="mt-4 grid gap-4 sm:grid-cols-2"
                      >
                        {signs.map((sign) => (
                          <div
                            key={sign.id}
                            className="rounded-2xl border border-border bg-background/60 p-3"
                          >
                            <p className="mb-2 font-medium">{sign.translations[locale]}</p>
                            <SignMedia
                              compact
                              media={sign.media}
                              word={sign.translations[locale]}
                              showCaptions={false}
                              className="rounded-2xl"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          </>
        )}
      </section>
    </div>
  );
}

// Horizontal offset of each stop on the winding path, in px from the centre: a slow zigzag.
const ROADMAP_WAVE = [0, 44, 72, 44, 0, -44, -72, -44];

/** A track's lessons as raised stops along one zigzag that carries on from the previous track. */
function LessonRoadmap({
  lessons,
  firstIndex,
  locale,
  progress,
  onStartLesson,
}: {
  lessons: AtlasLesson[];
  firstIndex: number;
  locale: AtlasLocale;
  progress: UserAtlasProgress;
  onStartLesson(lessonId: string): void;
}) {
  const t = useTranslations("atlas");

  return (
    <ol className="mx-auto flex w-full max-w-sm flex-col items-center gap-7 py-2">
      {lessons.map((lesson, index) => {
        const state = lessonState(atlasCurriculum, progress, lesson);
        const stateKey = state === "in-progress" ? "inProgress" : state;
        const actionLabel =
          state === "completed" ? t("path.replay") : state === "in-progress" ? t("path.continue") : t("path.start");
        const StateIcon = state === "locked" ? LockKeyhole : state === "completed" ? Check : Star;
        const isNext = state === "available" || state === "in-progress";
        const offset = ROADMAP_WAVE[(firstIndex + index) % ROADMAP_WAVE.length] ?? 0;
        const detailsId = `${lesson.id}-details`;
        return (
          <li key={lesson.id} className="relative flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}>
            {isNext && (
              <span
                aria-hidden="true"
                className="relative mb-3 rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold text-brand after:absolute after:left-1/2 after:top-full after:size-3 after:-translate-x-1/2 after:-translate-y-1.5 after:rotate-45 after:border-b-2 after:border-r-2 after:border-border after:bg-background"
              >
                {actionLabel}
              </span>
            )}
            <button
              type="button"
              disabled={state === "locked"}
              aria-label={`${lesson.title[locale]}: ${actionLabel}`}
              aria-describedby={detailsId}
              onClick={() => onStartLesson(lesson.id)}
              className={cn(
                "grid h-[60px] w-[68px] place-items-center rounded-[50%] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-safe:transition-[transform,box-shadow] motion-safe:duration-100 disabled:cursor-not-allowed",
                state === "locked"
                  ? "bg-muted text-muted-foreground shadow-[0_6px_0_color-mix(in_oklab,var(--muted-foreground)_45%,transparent)]"
                  : "bg-brand text-brand-foreground shadow-[0_6px_0_color-mix(in_oklab,var(--brand)_65%,black)] active:translate-y-1.5 active:shadow-none",
                isNext && "ring-[6px] ring-brand/25 ring-offset-4 ring-offset-background",
              )}
            >
              <StateIcon aria-hidden="true" strokeWidth={2.75} className="size-7" />
            </button>
            <div
              id={detailsId}
              className={cn(
                "absolute top-1/2 w-28 -translate-y-1/2 text-sm leading-snug sm:w-36",
                isNext && "top-[calc(50%+1.25rem)]",
                offset > 0 ? "right-[calc(100%+0.75rem)] text-right" : "left-[calc(100%+0.75rem)]",
              )}
            >
              <p className="font-semibold">{lesson.title[locale]}</p>
              <p className="text-xs text-muted-foreground">
                {t(`path.state.${stateKey}`)}
                <span className="sr-only">
                  {", "}
                  {t("path.lessonMeta", { signs: lesson.signIds.length, exercises: lesson.exerciseIds.length })}
                  {state === "locked" && `. ${t("path.lockedHint")}`}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function LessonPlayer({
  feedbackFocus,
  lesson,
  locale,
  progress,
  reducedMotion,
  session,
  stepHeading,
}: {
  feedbackFocus: RefObject<HTMLDivElement | null>;
  lesson: AtlasLesson;
  locale: AtlasLocale;
  progress: UserAtlasProgress;
  reducedMotion: boolean;
  session: LessonSession;
  stepHeading: RefObject<HTMLHeadingElement | null>;
}) {
  const t = useTranslations("atlas");
  const advanceStudy = useAtlasProgress((state) => state.advanceStudy);
  const advanceExercise = useAtlasProgress((state) => state.advanceExercise);
  const leaveLesson = useAtlasProgress((state) => state.leaveLesson);
  const revealSign = useAtlasProgress((state) => state.revealSign);
  const sign = signById(lesson.signIds[session.studyIndex] ?? "");
  const showGesture =
    sign !== undefined &&
    !sign.media.placeholder &&
    sign.gestureDescription[locale] !== sign.media.captions[locale];
  const exerciseId = lesson.exerciseIds[session.exerciseIndex];
  const exercise = atlasCurriculum.exercises.find(
    (item) => item.id === exerciseId,
  );
  const position =
    session.phase === "study"
      ? session.studyIndex
      : lesson.signIds.length + session.exerciseIndex;
  const totalSteps = lesson.signIds.length + lesson.exerciseIds.length;
  const stepKey =
    session.phase === "study"
      ? `${lesson.id}:study:${session.studyIndex}`
      : session.phase === "exercises"
        ? `${lesson.id}:exercise:${session.exerciseIndex}`
        : `${lesson.id}:summary`;

  return (
    <LessonStepTransition stepKey={stepKey} reducedMotion={reducedMotion}>
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <button
        type="button"
        onClick={leaveLesson}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("lesson.back")}
      </button>

      <header className="space-y-3">
        <h1
          className="font-serif text-3xl font-normal leading-tight tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.28)] focus-visible:outline-2 focus-visible:outline-white sm:text-4xl"
        >
          {lesson.title[locale]}
        </h1>
        <AtlasProgressBar
          current={position}
          total={totalSteps}
          label={t("lesson.progressLabel")}
        />
      </header>

      {session.phase === "study" && sign !== undefined && (
        <section className="space-y-5 rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-8">
          <p className="text-sm text-muted-foreground">
            {t("lesson.signPosition", {
              current: session.studyIndex + 1,
              total: lesson.signIds.length,
            })}
          </p>
          <h2
            ref={stepHeading}
            tabIndex={-1}
            aria-live="polite"
            className="font-serif text-2xl font-normal focus-visible:outline-2 focus-visible:outline-ring sm:text-3xl"
          >
            {sign.translations[locale]}
          </h2>
          {session.revealedSignIds.includes(sign.id) ? (
            <div className="space-y-4">
              <SignMedia
                key={sign.id}
                media={sign.media}
                word={sign.translations[locale]}
                showCaptions={sign.media.captions[locale] !== sign.translations[locale]}
                className="rounded-3xl border border-border bg-background/70 p-4 shadow-inner sm:p-6"
                learningAids={showGesture ? getLearningAids(sign, progress.level) : undefined}
              />
              {showGesture && (
                <div>
                  <h3 className="font-medium">{t("lesson.gestureTitle")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {sign.gestureDescription[locale]}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => revealSign(sign.id)}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-brand bg-brand px-6 py-2.5 font-semibold text-brand-foreground shadow-sm transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("lesson.study")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          )}
          <button
            type="button"
            disabled={!session.revealedSignIds.includes(sign.id)}
            onClick={() => advanceStudy(lesson)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background px-5 py-2 font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {session.studyIndex + 1 < lesson.signIds.length
              ? t("lesson.nextSign")
              : t("lesson.startExercises")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </section>
      )}

      {session.phase === "exercises" &&
        exercise !== undefined &&
        (exercise.type === "match-pairs" ? (
          <MatchPairsExercise
            exercise={exercise}
            feedbackFocus={feedbackFocus}
            isLast={session.exerciseIndex + 1 === lesson.exerciseIds.length}
            locale={locale}
            reducedMotion={reducedMotion}
            session={session}
            stepHeading={stepHeading}
            totalExercises={lesson.exerciseIds.length}
            onContinue={() => advanceExercise(atlasCurriculum, lesson)}
          />
        ) : (
          <ChoiceExercise
            exercise={exercise}
            feedbackFocus={feedbackFocus}
            isLast={session.exerciseIndex + 1 === lesson.exerciseIds.length}
            locale={locale}
            reducedMotion={reducedMotion}
            session={session}
            stepHeading={stepHeading}
            totalExercises={lesson.exerciseIds.length}
            onContinue={() => advanceExercise(atlasCurriculum, lesson)}
          />
        ))}

      {session.phase === "summary" && (
        <LessonSummary
          lesson={lesson}
          locale={locale}
          reducedMotion={reducedMotion}
          session={session}
          stepHeading={stepHeading}
        />
      )}
    </div>
    </LessonStepTransition>
  );
}

function ChoiceExercise({
  exercise,
  feedbackFocus,
  isLast,
  locale,
  onContinue,
  reducedMotion,
  session,
  stepHeading,
  totalExercises,
}: {
  exercise: Exclude<AtlasExercise, AtlasMatchPairsExercise>;
  feedbackFocus: RefObject<HTMLDivElement | null>;
  isLast: boolean;
  locale: AtlasLocale;
  onContinue(): void;
  reducedMotion: boolean;
  session: LessonSession;
  stepHeading: RefObject<HTMLHeadingElement | null>;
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
  useEffect(() => {
    if (manualAnswer !== null) feedbackFocus.current?.focus();
  }, [feedbackFocus, manualAnswer]);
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
    <section className="space-y-5 rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-8">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {t("exercises.position", {
            current: session.exerciseIndex + 1,
            total: totalExercises,
          })}
        </p>
        <h2 className="font-serif text-2xl font-normal">{t("exercises.heading")}</h2>
        <h3
          ref={stepHeading}
          tabIndex={-1}
          aria-live="polite"
          className="font-medium focus-visible:outline-2 focus-visible:outline-ring"
        >
          {exercise.prompt[locale]}
        </h3>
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
            showCaptions={targetSign.media.captions[locale] !== targetSign.translations[locale]}
            className="rounded-3xl border border-border bg-background/70 p-4 shadow-inner sm:p-6"
          />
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
                  showCaptions={choiceSign.media.captions[locale] !== choiceSign.translations[locale]}
                  className="rounded-2xl border border-border bg-background/60 p-2"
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
              className="min-h-12 rounded-2xl border border-border bg-background/75 px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-soft/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-brand aria-pressed:bg-brand-soft disabled:cursor-default"
            >
              {label}
            </button>
          );
        })}
      </div>

      {answer !== null && (
        <FeedbackTransition reducedMotion={reducedMotion}>
        <div
          ref={feedbackFocus}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="space-y-3 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <p
            className="flex items-center gap-2 font-semibold text-foreground"
          >
            {answer.correct ? (
              <CircleCheck
                aria-hidden="true"
                className="size-5 shrink-0 text-brand"
              />
            ) : (
              <CircleX
                aria-hidden="true"
                className="size-5 shrink-0 text-destructive"
              />
            )}
            <span>
              {answer.correct
                ? t("exercises.correct")
                : t("exercises.incorrect")}
            </span>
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
              className="min-h-11 rounded-full border border-border bg-background px-5 py-2 font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("exercises.retry")}
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand bg-brand px-5 py-2 font-semibold text-brand-foreground shadow-sm transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {isLast ? t("exercises.finish") : t("exercises.continue")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
        </FeedbackTransition>
      )}
    </section>
  );
}

function MatchPairsExercise({
  exercise,
  feedbackFocus,
  isLast,
  locale,
  onContinue,
  reducedMotion,
  session,
  stepHeading,
  totalExercises,
}: {
  exercise: AtlasMatchPairsExercise;
  feedbackFocus: RefObject<HTMLDivElement | null>;
  isLast: boolean;
  locale: AtlasLocale;
  onContinue(): void;
  reducedMotion: boolean;
  session: LessonSession;
  stepHeading: RefObject<HTMLHeadingElement | null>;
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
  useEffect(() => {
    if (attemptResult !== null) feedbackFocus.current?.focus();
  }, [attemptResult, feedbackFocus]);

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
  const corrections = exercise.pairs.map((pair) => pair.label[locale]).join("; ");

  return (
    <section className="space-y-5 rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-8">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {t("exercises.position", {
            current: session.exerciseIndex + 1,
            total: totalExercises,
          })}
        </p>
        <h2 className="font-serif text-2xl font-normal">{t("exercises.heading")}</h2>
        <h3
          ref={stepHeading}
          tabIndex={-1}
          aria-live="polite"
          className="font-medium focus-visible:outline-2 focus-visible:outline-ring"
        >
          {exercise.prompt[locale]}
        </h3>
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">
          {t("exercises.matchStatus", {
            count: matchedCount,
            total: exercise.pairs.length,
          })}
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <fieldset className="space-y-3 rounded-2xl border border-border bg-background/65 p-4">
          <legend className="mb-2 font-medium">
            {t("exercises.matchSignsLegend")}
          </legend>
          {signs.map((pair) => (
            <button
              key={pair.id}
              type="button"
              aria-label={t("media.demonstration", {
                word: pair.label[locale],
              })}
              aria-pressed={selectedSignId === pair.id}
              disabled={
                feedback !== null ||
                Object.hasOwn(matches, pair.id)
              }
              onClick={() => setSelectedSignId(pair.id)}
              className="w-full rounded-2xl border border-border bg-card/80 p-3 text-left transition-colors hover:border-brand hover:bg-brand-soft/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-brand aria-pressed:bg-brand-soft disabled:opacity-60"
            >
              <SignMedia
                compact
                media={pair.media}
                showCaptions={false}
                className="rounded-2xl"
              />
            </button>
          ))}
        </fieldset>

        <fieldset className="space-y-3 rounded-2xl border border-border bg-background/65 p-4">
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
                className="min-h-12 w-full rounded-2xl border border-border bg-card/80 px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-soft/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-brand aria-pressed:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pair.label[locale]}
              </button>
            );
          })}
        </fieldset>
      </div>

      {feedback !== null && (
        <FeedbackTransition reducedMotion={reducedMotion}>
        <div
          ref={feedbackFocus}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="space-y-3 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <p
            className="flex items-center gap-2 font-semibold text-foreground"
          >
            {feedback ? (
              <CircleCheck
                aria-hidden="true"
                className="size-5 shrink-0 text-brand"
              />
            ) : (
              <CircleX
                aria-hidden="true"
                className="size-5 shrink-0 text-destructive"
              />
            )}
            <span>
              {feedback ? t("exercises.correct") : t("exercises.incorrect")}
            </span>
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
              className="min-h-11 rounded-full border border-border bg-background px-5 py-2 font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("exercises.retry")}
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand bg-brand px-5 py-2 font-semibold text-brand-foreground shadow-sm transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {isLast ? t("exercises.finish") : t("exercises.continue")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
        </FeedbackTransition>
      )}
    </section>
  );
}

function LessonSummary({
  lesson,
  locale,
  reducedMotion,
  session,
  stepHeading,
}: {
  lesson: AtlasLesson;
  locale: AtlasLocale;
  reducedMotion: boolean;
  session: LessonSession;
  stepHeading: RefObject<HTMLHeadingElement | null>;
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
    <section className="space-y-6 rounded-[28px] border border-border/70 bg-background/95 p-5 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-8">
      <header className="flex items-center gap-3">
        {!reducedMotion && (
          <motion.span
            aria-hidden="true"
            data-atlas-celebration="true"
            initial={{ opacity: 0, scale: 0.7, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            <Sparkles className="size-7 text-brand" />
          </motion.span>
        )}
        <h2
          ref={stepHeading}
          tabIndex={-1}
          aria-live="polite"
          className="font-serif text-3xl font-normal focus-visible:outline-2 focus-visible:outline-ring sm:text-4xl"
        >
          {t("summary.title")}
        </h2>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-brand-soft/55 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-brand text-brand-foreground shadow-sm">
            <Sparkles aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-xl font-semibold">
              {t("summary.xp", { xp: completion?.xpGained ?? 0 })}
            </p>
          </div>
        </div>
        <p className="text-sm font-medium">
          {t("summary.score", { correct: score.correct, total: score.total })}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <ProgressStat
          icon={Award}
          value={t("summary.level", { level: progress.level })}
        />
        <ProgressStat
          icon={Flame}
          value={t("summary.streak", { days: progress.streak.current })}
        />
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-background/70 p-4 sm:p-5">
        <h3 className="font-serif text-xl font-normal">{t("summary.reviewTitle")}</h3>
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
          className="min-h-11 rounded-full border border-border bg-background px-5 py-2 font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("summary.backToPath")}
        </button>
        <button
          type="button"
          onClick={() => startLesson(lesson.id)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand bg-brand px-5 py-2 font-semibold text-brand-foreground shadow-sm transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("summary.replay")}
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </section>
  );
}
