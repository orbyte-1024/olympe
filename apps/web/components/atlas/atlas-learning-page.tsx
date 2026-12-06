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
  Circle,
  CircleCheck,
  CircleDot,
  CircleX,
  Flame,
  LockKeyhole,
  Play,
  Sparkles,
  Star,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import { AccessibilitySettings } from "@/components/ui/AccessibilitySettings";
import { SignMedia } from "@/components/atlas/sign-media";
import {
  useAtlasProgress,
  useAtlasProgressHydrated,
} from "@/lib/atlas-progress";
import {
  usePreferences,
  useReducedMotionPreference,
} from "@/lib/preferences";
import {
  isSolidSegment,
  summarizeAtlasPath,
  type ModulePathSummary,
} from "@/lib/atlas-path";
import { cn } from "@/lib/utils";
import styles from "./atlas-learning-page.module.css";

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

function restoreCorrectMatches(
  choiceId: string | undefined,
  pairs: readonly { id: string }[],
): Record<string, string> {
  if (choiceId === undefined) return {};

  let saved: unknown;
  try {
    saved = JSON.parse(choiceId);
  } catch {
    return {};
  }
  if (typeof saved !== "object" || saved === null || Array.isArray(saved)) {
    return {};
  }

  const validIds = new Set(pairs.map((pair) => pair.id));
  const restored: Record<string, string> = {};
  for (const [signId, wordId] of Object.entries(saved)) {
    if (validIds.has(signId) && signId === wordId) {
      restored[signId] = wordId;
    }
  }
  return restored;
}

function AtlasProgressBar({
  current,
  total,
  label,
  className,
  percent,
}: {
  current: number;
  total: number;
  label: string;
  className?: string;
  percent?: number;
}) {
  const value = Math.min(current, total);
  const percentage =
    percent ?? (total > 0 ? (value / total) * 100 : 0);

  return (
    <Progress.Root
      value={value}
      max={total}
      aria-label={label}
      aria-valuetext={`${value} / ${total}`}
      className={cn("w-full", className)}
    >
      <Progress.Track className={cn("w-full", styles.progressTrack)}>
        <Progress.Indicator
          className={styles.progressFill}
          style={{ width: `${value > 0 ? Math.max(percentage, 2) : 0}%` }}
        />
      </Progress.Track>
    </Progress.Root>
  );
}

function ProgressStat({
  icon: Icon,
  kind,
  label,
  value,
}: {
  icon: LucideIcon;
  kind: "level" | "xp" | "streak";
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-h-[4.25rem] items-center gap-3 rounded-[20px] border border-border/70 bg-card/80 px-4 py-3">
      <span className={styles.statIcon} data-kind={kind}>
        <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <span className="block text-lg font-bold leading-tight text-foreground">
          {value}
        </span>
      </span>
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
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/hero-bg.png')" }}
      />
      <div className="relative z-10">
        <div className="mx-auto flex max-w-[920px] items-center justify-between gap-4 px-6 pt-5 sm:pt-7">
          <Link
            href="/"
            aria-label={t("path.backHome")}
            className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/90 px-4 py-1 text-sm font-medium text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
      className={cn(
        "mx-auto mt-4 flex max-w-[920px] items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-sm",
        styles.glassSurface,
      )}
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
      className={cn(
        "mx-auto mt-4 flex max-w-[920px] items-center justify-between gap-4 rounded-2xl border border-destructive/40 px-4 py-3 text-sm",
        styles.glassSurface,
      )}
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
  const progressHydrated = useAtlasProgressHydrated();
  const progress = useAtlasProgress((state) => state.progress);
  const session = useAtlasProgress((state) => state.session);
  const syncStatus = useAtlasProgress((state) => state.syncStatus);
  const hydrationError = useAtlasProgress((state) => state.hydrationError);
  const startLesson = useAtlasProgress((state) => state.startLesson);
  const leaveLesson = useAtlasProgress((state) => state.leaveLesson);
  const retryHydration = useAtlasProgress((state) => state.retryHydration);
  const preferences = usePreferences();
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
      {progressHydrated && (syncStatus.pendingCount > 0 ||
        syncStatus.rejectedCount > 0 ||
        syncStatus.storageError) && (
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            "mx-auto mt-4 flex max-w-[920px] flex-col gap-1 rounded-2xl border px-4 py-3 text-sm text-muted-foreground",
            styles.glassSurface,
          )}
        >
          {(syncStatus.pendingCount > 0 || syncStatus.storageError) && (
            <span>{tSync("notSynced")}</span>
          )}
          {syncStatus.rejectedCount > 0 && (
            <span>{tSync("rejected")}</span>
          )}
        </p>
      )}
      {progressHydrated && hydrationError && (
        <ProgressStorageNotice onRetry={retryHydration} />
      )}
      {!progressHydrated ? (
        <PathLoading expandedText={preferences.textSize === "l"} />
      ) : session !== null && lesson !== undefined ? (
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
          expandedText={preferences.textSize === "l"}
          onStartLesson={startLesson}
          progress={progress}
          session={session}
        />
      )}
    </AtlasFrame>
  );
}

function PathLoading({ expandedText }: { expandedText: boolean }) {
  const t = useTranslations("atlas");
  const dictionaryGroupCount = Object.keys(malagasyDictionaryByLetter()).length;

  return (
    <section
      aria-label={t("path.loading")}
      aria-busy="true"
      className={cn(
        "mx-auto grid max-w-[920px] gap-5 px-6 pb-16 pt-8 sm:gap-7 sm:pt-10",
        styles.loadingPath,
      )}
      data-expanded-text={expandedText ? "true" : "false"}
    >
      <span className="sr-only" role="status">
        {t("path.loading")}
      </span>
      <div
        aria-hidden="true"
        className={cn(
          "grid gap-5 rounded-[28px] border p-6 sm:gap-6 sm:p-7",
          styles.glassSurface,
        )}
      >
        <div className={styles.loadingTitle} />
        <div className={styles.loadingLine} style={{ width: "68%" }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={styles.loadingStat} />
          <div className={styles.loadingStat} />
          <div className={styles.loadingStat} />
        </div>
        <div className={styles.loadingLine} />
        <div className={styles.loadingLine} />
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "space-y-10 rounded-[28px] border p-5 sm:p-7",
          styles.glassSurface,
        )}
      >
        {atlasCurriculum.tracks.map((track) => {
          const count = atlasCurriculum.lessons.filter(
            (lesson) => lesson.trackId === track.id,
          ).length;
          return (
            <article key={track.id} className="space-y-6">
              <div className={styles.loadingModuleHeader} />
              <ol className="m-0 list-none p-0">
                {Array.from({ length: count }, (_, index) => (
                  <li
                    key={`${track.id}-${index}`}
                    className={styles.loadingStep}
                    data-side={index % 2 === 0 ? "left" : "right"}
                  />
                ))}
              </ol>
            </article>
          );
        })}
        <div className="space-y-3">
          {Array.from({ length: dictionaryGroupCount }, (_, index) => (
            <div key={index} className={styles.loadingDictionaryItem} />
          ))}
        </div>
      </div>
    </section>
  );
}

const MODULE_ACCENTS = ["violet", "orange", "lagoon", "coral"] as const;

function LearningPath({
  expandedText,
  locale,
  onStartLesson,
  progress,
  session,
}: {
  expandedText: boolean;
  locale: AtlasLocale;
  onStartLesson(lessonId: string): void;
  progress: UserAtlasProgress;
  session: LessonSession | null;
}) {
  const t = useTranslations("atlas");
  const dictionaryGroups = useMemo(() => malagasyDictionaryByLetter(), []);
  const [expandedLetters, setExpandedLetters] = useState<Set<string>>(new Set());
  const path = useMemo(
    () => summarizeAtlasPath({ curriculum: atlasCurriculum, progress, session }),
    [progress, session],
  );

  return (
    <div className="mx-auto flex max-w-[920px] flex-col gap-5 px-6 pb-16 pt-8 sm:gap-7 sm:pt-10">
      <section
        aria-labelledby="atlas-path-title"
        className={cn(
          "rounded-[28px] border p-6 sm:p-7",
          styles.glassSurface,
        )}
      >
        <h1
          id="atlas-path-title"
          className="font-serif text-4xl font-normal leading-tight tracking-tight text-foreground sm:text-[2.75rem]"
        >
          {t("path.title")}
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {t("path.description")}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <ProgressStat
            icon={Star}
            kind="level"
            label={t("path.stats.level")}
            value={String(path.level)}
          />
          <ProgressStat
            icon={Zap}
            kind="xp"
            label={t("path.stats.xp")}
            value={t("path.xp", { xp: path.xp })}
          />
          <ProgressStat
            icon={Flame}
            kind="streak"
            label={t("path.stats.streak")}
            value={t("path.streak", { days: path.streakDays })}
          />
        </div>
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="font-medium">
              {t("path.lessonProgress")}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {path.completedCount}/{path.totalCount}
            </span>
          </div>
          <AtlasProgressBar
            current={path.completedCount}
            total={path.totalCount}
            label={t("path.lessonProgress")}
            percent={path.percent}
          />
        </div>
      </section>

      <section
        aria-label={t("path.modulesLabel")}
        className={cn(
          "space-y-6 rounded-[28px] border p-5 sm:p-7",
          styles.glassSurface,
        )}
      >
        {path.totalCount === 0 && (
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
        {path.totalCount > 0 && (
          <>
            <div className="space-y-10">
              {path.modules.map((pathModule) => {
                const accent =
                  MODULE_ACCENTS[(pathModule.number - 1) % MODULE_ACCENTS.length] ??
                  MODULE_ACCENTS[0];
                return (
                  <article key={pathModule.track.id} className="space-y-6">
                    <header
                      data-accent={accent}
                      className={cn(
                        "flex items-start gap-4 rounded-[22px] border p-4 sm:items-center sm:px-5 sm:py-4",
                        styles.moduleHeader,
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-12 shrink-0 place-items-center rounded-2xl",
                          styles.moduleIcon,
                        )}
                      >
                        {pathModule.locked ? (
                          <LockKeyhole
                            aria-hidden="true"
                            className="size-6"
                            strokeWidth={2.25}
                          />
                        ) : (
                          <BookOpen
                            aria-hidden="true"
                            className="size-6"
                            strokeWidth={2.25}
                          />
                        )}
                      </span>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t("path.moduleLabel", {
                            number: pathModule.number,
                            completed: pathModule.completedCount,
                            total: pathModule.totalCount,
                          })}
                        </p>
                        <h2 className="font-serif text-2xl font-normal leading-tight sm:text-[1.625rem]">
                          {pathModule.track.title[locale]}
                        </h2>
                        <p className="text-sm leading-relaxed sm:text-[0.9375rem]">
                          {pathModule.locked
                            ? t("path.moduleLocked", {
                                number: pathModule.number - 1,
                              })
                            : pathModule.track.description[locale]}
                        </p>
                      </div>
                    </header>
                    <LessonRoadmap
                      accent={accent}
                      expandedText={expandedText}
                      locale={locale}
                      module={pathModule}
                      onStartLesson={onStartLesson}
                    />
                  </article>
                );
              })}
            </div>
            <section
              aria-label={t("dictionary.label")}
              className="rounded-[28px] border border-border bg-background/95 p-5 shadow-sm backdrop-blur-md sm:p-7"
            >
              <h2 className="font-serif text-xl font-normal sm:text-2xl">
                {t("dictionary.title")}
              </h2>
              <div className="mt-5 space-y-3">
                {Object.entries(dictionaryGroups).map(([letter, signs]) => {
                  const open = expandedLetters.has(letter);
                  return (
                    <div
                      key={letter}
                      className="rounded-2xl border border-border bg-background/70 p-4"
                    >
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
                        <span className="text-sm text-muted-foreground">
                          {signs.length}
                        </span>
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
                              <p className="mb-2 font-medium">
                                {sign.translations[locale]}
                              </p>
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

type ModuleAccent = (typeof MODULE_ACCENTS)[number];

function LessonRoadmap({
  accent,
  expandedText,
  locale,
  module,
  onStartLesson,
}: {
  accent: ModuleAccent;
  expandedText: boolean;
  locale: AtlasLocale;
  module: ModulePathSummary;
  onStartLesson(lessonId: string): void;
}) {
  const t = useTranslations("atlas");
  const steps = module.steps;
  const desktopPathHeight = steps.length * 140;
  const stackedPathHeight = steps.length * 352;

  return (
    <div
      className={styles.modulePath}
      data-accent={accent}
      data-expanded-text={expandedText ? "true" : "false"}
    >
      <svg
        aria-hidden="true"
        className={styles.desktopConnector}
        viewBox={`0 0 880 ${desktopPathHeight}`}
        preserveAspectRatio="none"
      >
        {steps.slice(0, -1).map((step, index) => {
          const next = steps[index + 1];
          if (next === undefined) return null;
          const fromX = index % 2 === 0 ? 350 : 510;
          const toX = (index + 1) % 2 === 0 ? 350 : 510;
          const fromY = index * 140 + 70;
          const toY = (index + 1) * 140 + 70;
          const path = `M ${fromX} ${fromY} C ${fromX} ${fromY + 50}, ${toX} ${toY - 50}, ${toX} ${toY}`;
          return (
            <g key={`${step.lesson.id}-${next.lesson.id}`}>
              <path className={styles.connectorTrack} d={path} />
              {isSolidSegment(step, next) && (
                <path className={styles.connectorCompleted} d={path} />
              )}
            </g>
          );
        })}
      </svg>
      <svg
        aria-hidden="true"
        className={styles.stackedConnector}
        viewBox={`0 0 880 ${stackedPathHeight}`}
        preserveAspectRatio="none"
      >
        {steps.slice(0, -1).map((step, index) => {
          const next = steps[index + 1];
          if (next === undefined) return null;
          const fromY = index * 352 + 176;
          const toY = (index + 1) * 352 + 176;
          const path = `M 440 ${fromY} L 440 ${toY}`;
          return (
            <g key={`${step.lesson.id}-${next.lesson.id}`}>
              <path className={styles.connectorTrack} d={path} />
              {isSolidSegment(step, next) && (
                <path className={styles.connectorCompleted} d={path} />
              )}
            </g>
          );
        })}
      </svg>
      <ol className="m-0 list-none p-0">
        {steps.map((step, index) => {
          const { lesson, status } = step;
          const statusKey =
            status === "in-progress" ? "inProgress" : status;
          const statusLabel = t(`path.state.${statusKey}`);
          const actionLabel =
            step.action === undefined
              ? status === "completed"
                ? t("path.replay")
                : null
              : t(`path.${step.action === "continue" ? "continue" : "start"}`);
          const StateIcon =
            status === "locked"
              ? LockKeyhole
              : status === "completed"
                ? Check
                : status === "available"
                  ? BookOpen
                  : status === "in-progress"
                    ? Play
                    : Star;
          const side = index % 2 === 0 ? "left" : "right";
          const isLocked = status === "locked";
          const isHighlighted = step.action !== undefined;
          const describedBy = `${lesson.id}-details`;
          const accessibleName = [
            `${lesson.title[locale]}: ${statusLabel}`,
            actionLabel,
          ]
            .filter(Boolean)
            .join(" — ");

          return (
            <li
              key={lesson.id}
              className={styles.stepRow}
              data-atlas-step={status}
            >
              <div className={styles.stepPositioned} data-side={side}>
                {isHighlighted && actionLabel !== null && (
                  <span className={styles.stepBubble} aria-hidden="true">
                    {actionLabel}
                  </span>
                )}
                <div className={styles.stepNode} data-status={status}>
                  <span className={styles.stepFloor} aria-hidden="true" />
                  {isHighlighted && (
                    <span className={styles.petalRing} aria-hidden="true">
                      {Array.from({ length: 8 }, (_, petal) => (
                        <span key={petal} />
                      ))}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={isLocked}
                    aria-disabled={isLocked}
                    aria-label={accessibleName}
                    aria-describedby={describedBy}
                    data-atlas-step-button={status}
                    onClick={() => onStartLesson(lesson.id)}
                    className={styles.stepCircle}
                  >
                    <StateIcon
                      aria-hidden="true"
                      className={status === "completed" ? "size-9" : "size-8"}
                      strokeWidth={status === "completed" ? 3.5 : 2.5}
                    />
                  </button>
                </div>
              </div>
              <div
                id={describedBy}
                className={styles.stepLabel}
                data-side={side}
              >
                <p className="text-[1.0625rem] font-semibold leading-snug text-foreground">
                  {lesson.title[locale]}
                </p>
                <p
                  className={styles.stepStatus}
                  data-status={status}
                >
                  {statusLabel}
                  {isLocked && (
                    <span className="sr-only">
                      {`. ${t("path.lockedHint")}`}
                    </span>
                  )}
                </p>
                <span className="sr-only">
                  {t("path.lessonMeta", {
                    signs: lesson.signIds.length,
                    exercises: lesson.exerciseIds.length,
                  })}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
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

      <header
        className={cn(
          "space-y-3 rounded-[28px] border p-5 sm:p-8",
          styles.glassSurface,
        )}
      >
        <h1
          className="font-serif text-3xl font-normal leading-tight tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:text-4xl"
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
        <section
          className={cn(
            "space-y-5 rounded-[28px] border p-5 sm:p-8",
            styles.glassSurface,
          )}
        >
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
            key={exercise.id}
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
  const hidesAnswerCaption =
    exercise.type === "video-recognition" ||
    exercise.type === "sign-to-word";

  return (
    <section
      className={cn(
        "space-y-5 rounded-[28px] border p-5 sm:p-8",
        styles.glassSurface,
      )}
    >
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
            accessibleLabel={
              hidesAnswerCaption
                ? t("exercises.videoRecognitionMedia")
                : undefined
            }
            word={
              hidesAnswerCaption
                ? undefined
                : targetSign.translations[locale]
            }
            showCaptions={
              !hidesAnswerCaption &&
              targetSign.media.captions[locale] !== targetSign.translations[locale]
            }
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

export function MatchPairsExercise({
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
  const words = useMemo(() => {
    const shuffledWords = shuffled(exercise.pairs);
    if (
      shuffledWords.length > 1 &&
      shuffledWords.every((pair, index) => pair.id === signs[index]?.id)
    ) {
      return [...shuffledWords.slice(1), shuffledWords[0]!];
    }
    return shuffledWords;
  }, [exercise.pairs, signs]);
  const [attemptResult, setAttemptResult] = useState<boolean | null>(null);
  const [retrying, setRetrying] = useState(false);
  const storedAnswer = session.answers.find(
    (answer) => answer.exerciseId === exercise.id,
  );
  const [matches, setMatches] = useState<Record<string, string>>(() =>
    restoreCorrectMatches(storedAnswer?.choiceId, exercise.pairs),
  );
  const [selection, setSelection] = useState<{
    side: "sign" | "word";
    id: string;
  } | null>(null);
  const [incorrectPair, setIncorrectPair] = useState<{
    signId: string;
    wordId: string;
  } | null>(null);
  const [hadMistake, setHadMistake] = useState(
    () => storedAnswer?.correct === false,
  );
  const [playingPairId, setPlayingPairId] = useState<string | null>(null);
  const [dragEnabled, setDragEnabled] = useState(false);
  const [draggingSignId, setDraggingSignId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const feedback =
    attemptResult ?? (retrying ? null : storedAnswer?.correct ?? null);
  useEffect(() => {
    if (attemptResult !== null) feedbackFocus.current?.focus();
  }, [attemptResult, feedbackFocus]);

  useEffect(() => {
    const pointerQuery = window.matchMedia?.("(pointer: fine)");
    if (pointerQuery === undefined) return;

    const updatePointer = () => setDragEnabled(pointerQuery.matches);
    updatePointer();
    pointerQuery.addEventListener?.("change", updatePointer);
    return () => pointerQuery.removeEventListener?.("change", updatePointer);
  }, []);

  const matchedCount = Object.keys(matches).length;
  const corrections = exercise.pairs.map((pair) => pair.label[locale]).join("; ");
  const stateLabel = (
    state: "available" | "selected" | "matched" | "incorrect",
  ) => {
    switch (state) {
      case "available":
        return t("exercises.matchStateAvailable");
      case "selected":
        return t("exercises.matchStateSelected");
      case "matched":
        return t("exercises.matchStateMatched");
      case "incorrect":
        return t("exercises.matchStateIncorrect");
    }
  };

  function isMatchedSign(signId: string) {
    return Object.hasOwn(matches, signId);
  }

  function isMatchedWord(wordId: string) {
    return Object.values(matches).includes(wordId);
  }

  function completeMatch(signId: string, wordId: string) {
    if (
      feedback !== null ||
      isMatchedSign(signId) ||
      isMatchedWord(wordId)
    ) {
      return;
    }
    if (
      !exercise.pairs.some((pair) => pair.id === signId) ||
      !exercise.pairs.some((pair) => pair.id === wordId)
    ) {
      return;
    }

    setSelection(null);
    setDropTargetId(null);
    if (signId !== wordId) {
      setIncorrectPair({ signId, wordId });
      setHadMistake(true);
      return;
    }

    const nextMatches = { ...matches, [signId]: wordId };
    setMatches(nextMatches);
    setIncorrectPair(null);
    setPlayingPairId(null);
    if (Object.keys(nextMatches).length === exercise.pairs.length) {
      const correct = !hadMistake;
      recordAnswer(exercise.id, JSON.stringify(nextMatches), correct);
      setAttemptResult(correct);
      setRetrying(false);
    }
  }

  function activateItem(side: "sign" | "word", id: string) {
    if (
      feedback !== null ||
      (side === "sign" ? isMatchedSign(id) : isMatchedWord(id))
    ) {
      return;
    }

    setIncorrectPair(null);
    setDropTargetId(null);
    if (selection === null) {
      setSelection({ side, id });
      return;
    }
    if (selection.side === side) {
      setSelection(
        selection.id === id ? null : { side, id },
      );
      return;
    }

    const signId = side === "sign" ? id : selection.id;
    const wordId = side === "word" ? id : selection.id;
    completeMatch(signId, wordId);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>, wordId: string) {
    event.preventDefault();
    const signId = event.dataTransfer.getData("text/plain");
    setDraggingSignId(null);
    setDropTargetId(null);
    if (dragEnabled && signId !== "" && signId === draggingSignId) {
      setIncorrectPair(null);
      completeMatch(signId, wordId);
    }
  }

  return (
    <section
      onKeyDown={(event) => {
        if (event.key === "Escape" && selection !== null) {
          event.preventDefault();
          setSelection(null);
        }
      }}
      className={cn(
        "space-y-5 rounded-[28px] border p-5 sm:p-8",
        styles.glassSurface,
      )}
    >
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
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-sm text-muted-foreground"
        >
          {t("exercises.matchStatus", {
            count: matchedCount,
            total: exercise.pairs.length,
          })}
          {incorrectPair !== null && (
            <span className="ml-2 text-destructive">
              {t("exercises.matchIncorrectPair")}
            </span>
          )}
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <fieldset className="space-y-3 rounded-2xl border border-border bg-background/65 p-4">
          <legend className="mb-2 font-medium break-words" style={{ overflowWrap: "anywhere" }}>
            {t("exercises.matchSignsLegend")}
          </legend>
          {signs.map((pair, index) => {
            const matched = isMatchedSign(pair.id);
            const selected =
              selection?.side === "sign" && selection.id === pair.id;
            const incorrect = incorrectPair?.signId === pair.id;
            const state = matched
              ? "matched"
              : incorrect
                ? "incorrect"
                : selected
                  ? "selected"
                  : "available";
            const stateText = stateLabel(state);
            const playerId = `${exercise.id}-match-video-${index + 1}`;
            const playing = playingPairId === pair.id;

            return (
              <div
                key={pair.id}
                className="space-y-2"
                data-match-state={state}
              >
                <div className="relative">
                  <SignMedia
                    compact
                    interactive={false}
                    media={pair.media}
                    showCaptions={false}
                    className="rounded-2xl"
                  />
                  <button
                    type="button"
                    aria-label={t("exercises.matchSignButton", {
                      number: index + 1,
                      state: stateText,
                    })}
                    aria-pressed={selected}
                    disabled={feedback !== null || matched}
                    draggable={dragEnabled && feedback === null && !matched}
                    data-match-side="sign"
                    data-match-id={pair.id}
                    data-match-state={state}
                    data-shake={incorrect && !reducedMotion}
                    onClick={() => activateItem("sign", pair.id)}
                    onDragStart={(event) => {
                      if (!dragEnabled || matched) {
                        event.preventDefault();
                        return;
                      }
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", pair.id);
                      setDraggingSignId(pair.id);
                    }}
                    onDragEnd={() => {
                      setDraggingSignId(null);
                      setDropTargetId(null);
                    }}
                    className={cn(
                      "absolute inset-0 z-10 rounded-2xl border-4 border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      selected && "border-brand",
                      matched && "border-success",
                      incorrect && "border-destructive",
                      incorrect && !reducedMotion && styles.matchShake,
                    )}
                  />
                </div>
                <p
                  className={cn(
                    "flex min-h-6 flex-wrap items-center gap-2 text-sm font-medium",
                    state === "matched" && "text-success",
                    state === "selected" && "text-brand",
                    state === "incorrect" && "text-destructive",
                    state === "available" && "text-muted-foreground",
                  )}
                  data-match-state={state}
                >
                  {state === "matched" ? (
                    <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                  ) : state === "incorrect" ? (
                    <CircleX aria-hidden="true" className="size-4 shrink-0" />
                  ) : state === "selected" ? (
                    <CircleDot aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <Circle aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  <span className="min-w-0 break-words" style={{ overflowWrap: "anywhere" }}>
                    {state === "matched"
                      ? t("exercises.matchPairMatched")
                      : stateText}
                  </span>
                </p>
                <button
                  type="button"
                  aria-expanded={playing}
                  aria-controls={playerId}
                  onClick={() =>
                    setPlayingPairId((current) =>
                      current === pair.id ? null : pair.id,
                    )
                  }
                  className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm font-medium text-foreground hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Play aria-hidden="true" className="size-4" />
                  {playing
                    ? t("exercises.matchHideVideo", { number: index + 1 })
                    : t("exercises.matchPlayVideo", { number: index + 1 })}
                </button>
                {playing && (
                  <div
                    id={playerId}
                    className="rounded-2xl border border-border bg-background/70 p-3"
                  >
                    <SignMedia
                      media={pair.media}
                      accessibleLabel={t(
                        "exercises.matchVideoAccessibleLabel",
                        { number: index + 1 },
                      )}
                      showCaptions={false}
                      className="rounded-2xl"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </fieldset>

        <fieldset className="space-y-3 rounded-2xl border border-border bg-background/65 p-4">
          <legend className="mb-2 font-medium break-words" style={{ overflowWrap: "anywhere" }}>
            {t("exercises.matchWordsLegend")}
          </legend>
          {words.map((pair) => {
            const matched = isMatchedWord(pair.id);
            const selected =
              selection?.side === "word" && selection.id === pair.id;
            const incorrect = incorrectPair?.wordId === pair.id;
            const state = matched
              ? "matched"
              : incorrect
                ? "incorrect"
                : selected
                  ? "selected"
                  : "available";
            const stateText = stateLabel(state);
            return (
              <button
                key={pair.id}
                type="button"
                aria-label={t("exercises.matchWordButton", {
                  word: pair.label[locale],
                  state: stateText,
                })}
                aria-pressed={selected}
                disabled={feedback !== null || matched}
                data-match-side="word"
                data-match-id={pair.id}
                data-match-state={state}
                data-shake={incorrect && !reducedMotion}
                onClick={() => activateItem("word", pair.id)}
                onDragOver={(event) => {
                  if (dragEnabled && draggingSignId !== null && !matched) {
                    event.preventDefault();
                    setDropTargetId(pair.id);
                  }
                }}
                onDragLeave={() => setDropTargetId(null)}
                onDrop={(event) => handleDrop(event, pair.id)}
                className={cn(
                  "flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/80 px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-soft/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60",
                  selected && "border-brand bg-brand-soft",
                  matched && "border-success bg-success/10 text-success",
                  incorrect && "border-destructive bg-destructive/10 text-destructive",
                  dropTargetId === pair.id && "ring-2 ring-brand",
                  incorrect && !reducedMotion && styles.matchShake,
                )}
              >
                <span className="min-w-0 flex-1 break-words" style={{ overflowWrap: "anywhere" }}>
                  {pair.label[locale]}
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium">
                  {state === "matched" ? (
                    <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                  ) : state === "incorrect" ? (
                    <CircleX aria-hidden="true" className="size-4 shrink-0" />
                  ) : state === "selected" ? (
                    <CircleDot aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <Circle aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  <span className="break-words" style={{ overflowWrap: "anywhere" }}>
                    {state === "matched" ? t("exercises.matchPairMatched") : stateText}
                  </span>
                </span>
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
                setSelection(null);
                setIncorrectPair(null);
                setPlayingPairId(null);
                setHadMistake(false);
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
    <section
      className={cn(
        "space-y-6 rounded-[28px] border p-5 sm:p-8",
        styles.glassSurface,
      )}
    >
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
          kind="level"
          label={t("path.stats.level")}
          value={String(progress.level)}
        />
        <ProgressStat
          icon={Flame}
          kind="streak"
          label={t("path.stats.streak")}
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
