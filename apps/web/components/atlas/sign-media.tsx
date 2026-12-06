"use client";

import type { MediaSource } from "@olympe/contracts";
import { resolveMediaPresentation, youTubeVideoId } from "@olympe/contracts";
import type { LearningAids } from "@olympe/atlas";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useReducedMotionPreference } from "@/lib/preferences";
import { cn } from "@/lib/utils";

type SignMediaProps = {
  media: MediaSource;
  learningAids?: LearningAids;
  showCaptions?: boolean;
  /** Word shown in the accessible name of the media. */
  word?: string;
  /** Safe alternative text when the media label must not reveal an answer. */
  accessibleLabel?: string;
  /** Hides the playback controls, for compact choice cards. */
  compact?: boolean;
  /** Renders a non-interactive visual preview for a separate selection control. */
  interactive?: boolean;
  className?: string;
};

/**
 * Displays the demonstration of one sign.
 *
 * The stored media reference is resolved through `resolveMediaPresentation`,
 * which picks the requested angle and derives the loop, replay and slow
 * motion capabilities from the asset kind. Placeholder assets (and failed
 * loads) degrade to a clearly marked panel that still carries the localized
 * captions, so the component never shows broken media and never depends on
 * sound. The parent should key this component by sign id so the local
 * controls reset when the sign changes.
 */
export function SignMedia({
  media,
  learningAids,
  showCaptions = true,
  word,
  accessibleLabel,
  compact = false,
  interactive = true,
  className,
}: SignMediaProps) {
  const t = useTranslations("atlas.media");
  const locale = useLocale();
  const reducedMotion = useReducedMotionPreference();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [slowMotionOverride, setSlowMotionOverride] = useState<boolean>();
  const slowMotion = slowMotionOverride ?? learningAids?.slowMotion ?? false;
  const [preferSecondAngle, setPreferSecondAngle] = useState(false);
  const [failed, setFailed] = useState(false);

  const presentation = resolveMediaPresentation(media, {
    slowMotion,
    preferSecondAngle,
  });
  const isEmbed = youTubeVideoId(presentation.src) !== null;

  // Slow motion halves the playback rate; jsdom accepts the assignment too.
  useEffect(() => {
    const video = videoRef.current;
    if (video !== null) {
      video.playbackRate = presentation.playbackRate;
    }
  }, [presentation.playbackRate, presentation.src]);

  const captions = media.captions[locale];
  const alt = media.alt[locale];
  const wordLabel =
    word !== undefined ? t("demonstration", { word }) : alt;
  const accessibleTitle = accessibleLabel ?? wordLabel;
  const unavailable = failed && !media.placeholder;
  const showPanel = media.placeholder || failed;

  const replay = () => {
    const video = videoRef.current;
    if (video === null) return;
    video.currentTime = 0;
    const played = video.play();
    if (played !== undefined && typeof played.catch === "function") {
      played.catch(() => {
        // Autoplay refused: the learner can still use the native controls.
      });
    }
  };

  const showControls =
    interactive &&
    !compact &&
    !isEmbed &&
    (presentation.canReplay || presentation.canSlowDown || presentation.hasSecondAngle);

  return (
    <figure
      aria-hidden={!interactive}
      className={cn(
        "flex flex-col gap-2",
        !interactive && "pointer-events-none select-none",
        className,
      )}
      data-media-kind={showPanel ? "placeholder" : presentation.kind}
    >
      {showPanel ? (
        <div
          aria-hidden={!interactive}
          className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card p-4 text-center"
          data-atlas-media="placeholder"
        >
          <p className="text-sm text-muted-foreground">
            {unavailable ? t("unavailable") : t("placeholderNote")}
          </p>
        </div>
      ) : isEmbed ? (
        <iframe
          className="aspect-video w-full rounded-2xl border-0 bg-card"
          src={presentation.src}
          title={accessibleTitle}
          aria-hidden={!interactive}
          tabIndex={interactive ? undefined : -1}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : presentation.kind === "video" ? (
        <video
          ref={videoRef}
          className="aspect-video w-full rounded-2xl bg-card object-contain"
          src={presentation.src}
          aria-label={accessibleTitle}
          aria-hidden={!interactive}
          tabIndex={interactive ? undefined : -1}
          preload="metadata"
          loop={interactive && presentation.loop && !reducedMotion}
          autoPlay={interactive && !reducedMotion}
          muted
          playsInline
          controls={interactive}
          onError={() => setFailed(true)}
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- Sign demonstrations may use animated GIFs with unknown intrinsic dimensions. */
        <img
          className="aspect-video w-full rounded-2xl bg-card object-contain"
          src={presentation.src}
          alt={interactive ? accessibleTitle : ""}
          aria-hidden={!interactive}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}

      {showControls && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {presentation.canReplay && (
            <button
              type="button"
              onClick={replay}
              className="rounded-full border border-border px-3 py-1 text-sm text-foreground transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("replay")}
            </button>
          )}
          {presentation.canSlowDown && (
            <button
              type="button"
              aria-pressed={slowMotion}
              onClick={() =>
                setSlowMotionOverride((value) => !(value ?? learningAids?.slowMotion ?? false))
              }
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                slowMotion
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border text-foreground hover:bg-card",
              )}
            >
              {t("slowMotion")}
            </button>
          )}
          {presentation.hasSecondAngle && (
            <button
              type="button"
              aria-pressed={preferSecondAngle}
              onClick={() => setPreferSecondAngle((value) => !value)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                preferSecondAngle
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border text-foreground hover:bg-card",
              )}
            >
              {t("secondAngle")}
            </button>
          )}
        </div>
      )}

      {showCaptions && (
        <figcaption className="text-center text-sm text-muted-foreground">
          {captions}
        </figcaption>
      )}
      {learningAids?.textHint !== undefined &&
        learningAids.textHint !== null && (
          <p className="text-center text-sm text-muted-foreground">
            {learningAids.textHint[locale]}
          </p>
        )}
    </figure>
  );
}
