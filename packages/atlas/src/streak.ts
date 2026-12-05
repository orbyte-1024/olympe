import type { AtlasStreak } from "@olympe/contracts";

const MS_PER_DAY = 86_400_000;

/** Empty streak used before the first completed lesson. */
export function emptyStreak(): AtlasStreak {
  return { current: 0, longest: 0, lastCompletedDate: null };
}

function toUtcDate(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Calendar day that follows the given ISO day. */
export function nextDay(day: string): string {
  return formatUtcDate(new Date(toUtcDate(day).getTime() + MS_PER_DAY));
}

/** Number of whole days between two ISO days (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / MS_PER_DAY);
}

/**
 * Records a lesson completed on `day` and returns the updated streak.
 *
 * A day that continues the previous one increases the streak, the same day
 * twice is a no-op, and a gap resets the current streak to 1. The longest
 * streak never decreases. Days are plain ISO calendar dates, so the outcome
 * never depends on the machine time zone.
 */
export function updateStreak(streak: AtlasStreak, day: string): AtlasStreak {
  if (streak.lastCompletedDate === day) {
    return { ...streak };
  }

  const previous = streak.lastCompletedDate;
  const continues = previous !== null && daysBetween(previous, day) === 1;

  const current = continues ? streak.current + 1 : 1;

  return {
    current,
    longest: Math.max(streak.longest, current),
    lastCompletedDate: day,
  };
}

/** Whether completing a lesson on `day` continues the stored streak. */
export function continuesStreak(streak: AtlasStreak, day: string): boolean {
  return (
    streak.lastCompletedDate !== null &&
    daysBetween(streak.lastCompletedDate, day) === 1
  );
}
