import type { SignDifficulty } from "@olympe/contracts";

/** XP granted for a perfect answer on a difficulty 1 sign. */
export const BASE_XP_PER_CORRECT = 10;

/** Multiplier applied per difficulty tier. */
const DIFFICULTY_MULTIPLIER: Record<SignDifficulty, number> = {
  1: 1,
  2: 1.5,
  3: 2,
};

/** Minimum share of correct answers needed to earn XP at all. */
const MIN_ACCURACY_FOR_XP = 0.25;

/** Bonus granted when every answer of a round is correct. */
const PERFECT_ROUND_BONUS = 15;

export type XpInput = {
  /** Correct answers of the round. */
  correctAnswers: number;
  /** Total answers of the round, including wrong ones. */
  totalAnswers: number;
  /** Difficulty of the signs involved in the round. */
  difficulty: SignDifficulty;
};

/**
 * Computes the XP earned by one exercise round.
 *
 * The result is a pure function of its inputs: same round, same XP. XP scales
 * with accuracy and difficulty, is zero below a minimal accuracy, and adds a
 * fixed bonus for a perfect round.
 */
export function calculateXp(input: XpInput): number {
  const { correctAnswers, totalAnswers, difficulty } = input;

  if (totalAnswers <= 0 || correctAnswers <= 0 || correctAnswers > totalAnswers) {
    return 0;
  }

  const accuracy = correctAnswers / totalAnswers;
  if (accuracy < MIN_ACCURACY_FOR_XP) {
    return 0;
  }

  const base = Math.round(
    BASE_XP_PER_CORRECT * correctAnswers * DIFFICULTY_MULTIPLIER[difficulty],
  );
  const scaled = Math.round(base * accuracy);
  const perfectBonus =
    correctAnswers === totalAnswers && totalAnswers > 1 ? PERFECT_ROUND_BONUS : 0;

  return scaled + perfectBonus;
}

/** XP required to reach a level, level 1 included. Cumulative. */
export function xpForLevel(level: number): number {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError(`Level must be an integer >= 1, received ${level}.`);
  }
  if (level === 1) {
    return 0;
  }
  // Quadratic curve: 0, 100, 300, 600, 1000, ...
  return 100 * ((level - 1) * level) / 2;
}

/** Highest level reachable with the given XP. XP 0 is level 1. */
export function levelForXp(xp: number): number {
  if (!Number.isFinite(xp) || xp < 0) {
    throw new RangeError(`XP must be a finite number >= 0, received ${xp}.`);
  }

  let level = 1;
  while (xpForLevel(level + 1) <= xp) {
    level += 1;
  }
  return level;
}
