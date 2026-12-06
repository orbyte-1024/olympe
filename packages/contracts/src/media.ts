import { mediaKindSchema, type MediaKind, type MediaSource } from "./atlas";
import { z } from "zod";

/** Options the player passes to resolve a media for display. */
export const mediaPresentationOptionsSchema = z.object({
  /** Play the asset slowed down when the asset allows it. */
  slowMotion: z.boolean().default(false),
  /** Prefer the second camera angle when the asset provides one. */
  preferSecondAngle: z.boolean().default(false),
});
export type MediaPresentationOptions = z.input<
  typeof mediaPresentationOptionsSchema
>;

/** Resolved, display ready description of a sign media. */
export type MediaPresentation = {
  kind: MediaKind;
  src: string;
  /** Whether the asset should loop while displayed. */
  loop: boolean;
  /** Playback rate: 1 for normal speed, 0.5 for slow motion. */
  playbackRate: number;
  /** Whether a "replay" control makes sense for this asset. */
  canReplay: boolean;
  /** Whether a "slow motion" control can be offered for this asset. */
  canSlowDown: boolean;
  /** Whether a second angle is available and currently selected. */
  hasSecondAngle: boolean;
  /** Which angle is currently displayed. */
  activeAngle: "primary" | "second";
};

const SLOW_MOTION_RATE = 0.5;

function capabilitiesFor(kind: MediaKind, loop: boolean) {
  if (kind === "image") {
    return { loop: false, canReplay: false, canSlowDown: false };
  }
  if (kind === "gif") {
    // A gif loops on its own and its playback rate cannot be controlled.
    return { loop, canReplay: false, canSlowDown: false };
  }
  return { loop, canReplay: true, canSlowDown: true };
}

/**
 * Turns a stored media reference into a display ready presentation.
 *
 * Resolves the requested angle first, then derives loop, replay and slow
 * motion capabilities from the resolved asset kind. Falls back to the primary
 * angle when no second angle is stored, so callers never handle a missing
 * asset themselves.
 */
export function resolveMediaPresentation(
  media: MediaSource,
  options: Partial<MediaPresentationOptions> = {},
): MediaPresentation {
  const { slowMotion = false, preferSecondAngle = false } = options;

  const secondAngle = preferSecondAngle ? media.secondAngle : undefined;
  const kind = secondAngle?.kind ?? media.kind;
  const src = secondAngle?.src ?? media.src;
  const activeAngle: "primary" | "second" = secondAngle ? "second" : "primary";

  const capabilities = capabilitiesFor(kind, media.loop);
  const canSlowDown =
    capabilities.canSlowDown && media.slowMotionAvailable && activeAngle === "primary";
  const playbackRate =
    canSlowDown && slowMotion ? SLOW_MOTION_RATE : 1;

  return {
    kind,
    src,
    loop: capabilities.loop,
    playbackRate,
    canReplay: capabilities.canReplay,
    canSlowDown,
    hasSecondAngle: media.secondAngle !== undefined,
    activeAngle,
  };
}

/** Guard for callers that receive untrusted media payloads. */
export function isMediaKind(value: unknown): value is MediaKind {
  return mediaKindSchema.safeParse(value).success;
}

const YOUTUBE_EMBED_URL =
  /^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})(?:[?&].*)?$/;

/**
 * Video id of a YouTube embed URL, or null for any other media source.
 *
 * YouTube pages are not playable files: the web player must use an iframe and
 * the mobile player must open them externally.
 */
export function youTubeVideoId(src: string): string | null {
  return YOUTUBE_EMBED_URL.exec(src)?.[1] ?? null;
}
