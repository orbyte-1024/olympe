import type {
  AtlasReviewItem,
  UserAtlasProgress,
} from "@olympe/contracts";
import { levelForXp } from "./xp";

function chooseReviewItem(
  left: AtlasReviewItem,
  right: AtlasReviewItem,
): AtlasReviewItem {
  if (left.dueAt !== right.dueAt) {
    return left.dueAt < right.dueAt ? left : right;
  }
  if (left.reps !== right.reps) {
    return left.reps < right.reps ? left : right;
  }
  if (left.intervalDays !== right.intervalDays) {
    return left.intervalDays < right.intervalDays ? left : right;
  }
  if (left.ease !== right.ease) {
    return left.ease < right.ease ? left : right;
  }
  return left;
}

function mergeReviewQueues(
  left: readonly AtlasReviewItem[],
  right: readonly AtlasReviewItem[],
): AtlasReviewItem[] {
  const bySign = new Map<string, AtlasReviewItem>();
  for (const item of [...left, ...right]) {
    const previous = bySign.get(item.signId);
    bySign.set(
      item.signId,
      previous === undefined ? item : chooseReviewItem(previous, item),
    );
  }
  return [...bySign.values()].sort(
    (a, b) => a.dueAt.localeCompare(b.dueAt) || a.signId.localeCompare(b.signId),
  );
}

function mergeStreak(
  left: UserAtlasProgress["streak"],
  right: UserAtlasProgress["streak"],
): UserAtlasProgress["streak"] {
  const leftDate = left.lastCompletedDate;
  const rightDate = right.lastCompletedDate;

  let latestDate: string | null;
  let current: number;
  if (leftDate === null && rightDate === null) {
    latestDate = null;
    current = 0;
  } else if (leftDate === null) {
    latestDate = rightDate;
    current = right.current;
  } else if (rightDate === null) {
    latestDate = leftDate;
    current = left.current;
  } else if (leftDate > rightDate) {
    latestDate = leftDate;
    current = left.current;
  } else if (rightDate > leftDate) {
    latestDate = rightDate;
    current = right.current;
  } else {
    latestDate = leftDate;
    current = Math.max(left.current, right.current);
  }

  return {
    current,
    longest: Math.max(left.longest, right.longest, current),
    lastCompletedDate: latestDate,
  };
}

/**
 * Merges locally cached and server progress without double-counting additive
 * values. The same inputs produce the same output regardless of their order.
 */
export function mergeAtlasProgress(
  local: UserAtlasProgress,
  remote: UserAtlasProgress,
): UserAtlasProgress {
  const xp = Math.max(local.xp, remote.xp);
  const mastery: Record<string, number> = {};
  const signIds = new Set([
    ...Object.keys(local.mastery),
    ...Object.keys(remote.mastery),
  ]);
  for (const signId of [...signIds].sort()) {
    mastery[signId] = Math.max(
      local.mastery[signId] ?? 0,
      remote.mastery[signId] ?? 0,
    );
  }

  return {
    xp,
    level: Math.max(local.level, remote.level, levelForXp(xp)),
    streak: mergeStreak(local.streak, remote.streak),
    completedLessonIds: [
      ...new Set([
        ...local.completedLessonIds,
        ...remote.completedLessonIds,
      ]),
    ].sort(),
    mastery,
    reviewQueue: mergeReviewQueues(local.reviewQueue, remote.reviewQueue),
  };
}
