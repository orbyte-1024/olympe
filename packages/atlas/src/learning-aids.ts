import type { LocalizedText, SignItem } from "@olympe/contracts";

export type LearningAids = {
  slowMotion: boolean;
  textHint: LocalizedText | null;
};

/**
 * Offers extra support when the learner level is below the sign difficulty.
 * The aid never changes the media format.
 */
export function getLearningAids(
  sign: SignItem,
  learnerLevel: number,
): LearningAids {
  if (!Number.isInteger(learnerLevel) || learnerLevel < 1) {
    throw new RangeError(
      `Learner level must be an integer >= 1, received ${learnerLevel}.`,
    );
  }

  const needsSupport = learnerLevel < sign.difficulty;

  return {
    slowMotion:
      needsSupport &&
      sign.movementType === "dynamic" &&
      sign.media.kind === "video" &&
      sign.media.slowMotionAvailable,
    textHint: needsSupport ? sign.gestureDescription : null,
  };
}
