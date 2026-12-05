import type { AtlasReviewItem } from "@olympe/contracts";

/** Ease factor used for a brand new card. */
export const INITIAL_EASE = 2.5;

/** Ease factor can never drop below this value. */
export const MIN_EASE = 1.3;

/** First review delay, in days. */
const FIRST_INTERVAL_DAYS = 1;

/** Interval applied when a review is failed. */
const FAILED_INTERVAL_DAYS = 1;

/**
 * Creates the review entry for a sign that was just seen for the first time.
 * The card is due on the next day.
 */
export function createReviewItem(signId: string, day: string): AtlasReviewItem {
  return {
    signId,
    dueAt: nextReviewDay(day, FIRST_INTERVAL_DAYS),
    intervalDays: FIRST_INTERVAL_DAYS,
    ease: INITIAL_EASE,
    reps: 0,
  };
}

function nextReviewDay(day: string, intervalDays: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + intervalDays);
  return date.toISOString().slice(0, 10);
}

/**
 * Schedules the next review of a card after an attempt.
 *
 * A passing grade (`grade >= 3`) grows the interval by the current ease
 * factor and raises the ease slightly. A failing grade resets the card to a
 * one day delay and lowers the ease, without going below `MIN_EASE`.
 */
export function scheduleReview(
  item: AtlasReviewItem,
  grade: number,
  day: string,
): AtlasReviewItem {
  const passed = grade >= 3;

  if (!passed) {
    return {
      ...item,
      dueAt: nextReviewDay(day, FAILED_INTERVAL_DAYS),
      intervalDays: FAILED_INTERVAL_DAYS,
      ease: Math.max(MIN_EASE, item.ease - 0.2),
      reps: 0,
    };
  }

  const reps = item.reps + 1;
  const intervalDays =
    reps === 1 ? FIRST_INTERVAL_DAYS : Math.max(1, Math.round(item.intervalDays * item.ease));

  return {
    ...item,
    dueAt: nextReviewDay(day, intervalDays),
    intervalDays,
    ease: Math.min(3, item.ease + 0.1),
    reps,
  };
}

/**
 * Picks the signs to review on `day`, soonest due first.
 *
 * Only cards whose due day is `day` or earlier are returned, which keeps the
 * daily review load predictable on slow connections.
 */
export function selectReviews(
  queue: readonly AtlasReviewItem[],
  day: string,
  limit = Number.POSITIVE_INFINITY,
): AtlasReviewItem[] {
  return queue
    .filter((item) => item.dueAt <= day)
    .sort((a, b) => (a.dueAt === b.dueAt ? a.signId.localeCompare(b.signId) : a.dueAt.localeCompare(b.dueAt)))
    .slice(0, limit);
}
