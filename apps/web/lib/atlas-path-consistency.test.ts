import { beforeEach, describe, expect, it } from "vitest";
import type { AtlasLesson } from "@olympe/contracts";
import {
  atlasCurriculum,
  computeLessonCompletion,
  isLessonUnlocked,
  levelForXp,
  sessionScore,
  todayIsoDay,
  type LessonCompletion,
} from "@olympe/atlas";
import { initialProgress, useAtlasProgress } from "./atlas-progress";
import { summarizeAtlasPath } from "./atlas-path";

function lessonAfter(lesson: AtlasLesson): AtlasLesson {
  const next = atlasCurriculum.lessons.find(
    (candidate) =>
      candidate.trackId === lesson.trackId && candidate.order === lesson.order + 1,
  );
  if (next === undefined) throw new Error(`No lesson after "${lesson.id}".`);
  return next;
}

function choiceFor(exerciseId: string, correct: boolean): string {
  const exercise = atlasCurriculum.exercises.find(
    (item) => item.id === exerciseId,
  );
  if (exercise === undefined) throw new Error(`Unknown exercise "${exerciseId}".`);
  if (exercise.type === "match-pairs") return "all-pairs-matched";
  if (correct) return exercise.correctChoiceId;
  const wrong = exercise.choices.find(
    (choice) => choice.id !== exercise.correctChoiceId,
  );
  if (wrong === undefined) throw new Error(`No wrong choice for "${exerciseId}".`);
  return wrong.id;
}

/**
 * Plays a full lesson through the public store actions, exactly like the
 * player does, and returns the completion summary the store produced.
 */
function playLesson(
  lesson: AtlasLesson,
  isCorrect: (exerciseId: string) => boolean = () => true,
): LessonCompletion {
  useAtlasProgress.getState().startLesson(lesson.id);
  for (let index = 0; index < lesson.signIds.length; index += 1) {
    useAtlasProgress.getState().advanceStudy(lesson);
  }
  for (const exerciseId of lesson.exerciseIds) {
    const correct = isCorrect(exerciseId);
    useAtlasProgress.getState().answerExercise(
      exerciseId,
      choiceFor(exerciseId, correct),
      correct,
    );
    useAtlasProgress.getState().advanceExercise(atlasCurriculum, lesson);
  }
  const completion = useAtlasProgress.getState().lastCompletion;
  if (completion === null) {
    throw new Error(`Lesson "${lesson.id}" did not produce a completion.`);
  }
  return completion;
}

function pathSummary(progress = useAtlasProgress.getState().progress) {
  return summarizeAtlasPath({
    curriculum: atlasCurriculum,
    progress,
    session: useAtlasProgress.getState().session,
  });
}

const firstLesson = atlasCurriculum.lessons[0]!;

describe("atlas progress consistency", () => {
  beforeEach(() => {
    useAtlasProgress.getState().reset();
  });

  it("finishing a lesson updates XP, level, streak, counters and unlocking", () => {
    const completion = playLesson(firstLesson);
    const { progress, session } = useAtlasProgress.getState();
    const summary = pathSummary(progress);
    const steps = summary.modules.flatMap((module) => module.steps);
    const nextLesson = lessonAfter(firstLesson);

    expect(completion.correct).toBe(firstLesson.exerciseIds.length);
    expect(completion.xpGained).toBeGreaterThan(0);
    expect(completion.level).toBe(progress.level);
    expect(completion.streakDays).toBe(progress.streak.current);

    expect(progress.xp).toBe(completion.xpGained);
    expect(progress.level).toBe(levelForXp(progress.xp));
    expect(progress.streak.current).toBe(1);
    expect(progress.streak.longest).toBe(1);
    expect(progress.streak.lastCompletedDate).toBe(todayIsoDay());
    expect(progress.completedLessonIds).toEqual([firstLesson.id]);

    expect(summary.level).toBe(progress.level);
    expect(summary.xp).toBe(progress.xp);
    expect(summary.streakDays).toBe(progress.streak.current);
    expect(summary.completedCount).toBe(1);
    expect(summary.totalCount).toBe(atlasCurriculum.lessons.length);
    expect(summary.percent).toBeCloseTo(
      (1 / atlasCurriculum.lessons.length) * 100,
    );

    expect(
      steps.find((step) => step.lesson.id === firstLesson.id)?.status,
    ).toBe("completed");
    expect(isLessonUnlocked(atlasCurriculum, progress, nextLesson)).toBe(true);
    expect(
      steps.find((step) => step.lesson.id === nextLesson.id)?.status,
    ).toBe("current");
    expect(session?.phase).toBe("summary");
  });

  it("counts a replayed lesson once while still recording its XP", () => {
    const firstCompletion = playLesson(firstLesson);
    const afterFirst = useAtlasProgress.getState().progress;
    const secondCompletion = playLesson(firstLesson);
    const afterSecond = useAtlasProgress.getState().progress;

    expect(afterSecond.completedLessonIds).toEqual([firstLesson.id]);
    expect(new Set(afterSecond.completedLessonIds).size).toBe(
      afterSecond.completedLessonIds.length,
    );
    expect(pathSummary(afterFirst).completedCount).toBe(1);
    expect(pathSummary(afterSecond).completedCount).toBe(1);

    expect(secondCompletion.xpGained).toBe(firstCompletion.xpGained);
    expect(afterSecond.xp).toBe(afterFirst.xp + secondCompletion.xpGained);
    expect(afterSecond.level).toBe(levelForXp(afterSecond.xp));
    // Same calendar day: replaying never inflates the streak.
    expect(afterSecond.streak.current).toBe(1);
    expect(afterSecond.streak.longest).toBe(1);
    expect(afterSecond.streak.lastCompletedDate).toBe(
      afterFirst.streak.lastCompletedDate,
    );
  });

  it("keeps the end-of-lesson summary identical to what the store adds", () => {
    const before = useAtlasProgress.getState().progress;
    const beforeSnapshot = JSON.stringify(before);
    const completion = playLesson(firstLesson);
    const state = useAtlasProgress.getState();
    const after = state.progress;
    const session = state.session;
    if (session === null) throw new Error("Expected a finished session.");

    const score = sessionScore(session);
    expect(completion.correct).toBe(score.correct);
    expect(completion.total).toBe(score.total);
    expect(completion.total).toBe(firstLesson.exerciseIds.length);
    expect(after.xp - before.xp).toBe(completion.xpGained);
    expect(completion.level).toBe(after.level);
    expect(completion.streakDays).toBe(after.streak.current);
    expect(state.lastCompletion).toEqual(completion);
    // The store actions must produce exactly the pure completion calculation.
    expect(
      computeLessonCompletion({
        progress: before,
        curriculum: atlasCurriculum,
        lesson: firstLesson,
        session,
      }),
    ).toEqual({ progress: after, completion });
    expect(JSON.stringify(before)).toBe(beforeSnapshot);
  });

  it("reports the real first-attempt score when an answer is wrong", () => {
    const wrongExerciseId = firstLesson.exerciseIds[0]!;
    const completion = playLesson(
      firstLesson,
      (exerciseId) => exerciseId !== wrongExerciseId,
    );
    const state = useAtlasProgress.getState();
    const summary = sessionScore(state.session!);

    expect(completion.total).toBe(firstLesson.exerciseIds.length);
    expect(completion.correct).toBe(firstLesson.exerciseIds.length - 1);
    expect(summary).toEqual({
      correct: completion.correct,
      total: completion.total,
    });
    expect(state.progress.xp).toBe(completion.xpGained);
    expect(state.progress.xp).toBeGreaterThan(0);
  });

  it("derives a fresh summary for a brand new learner", () => {
    useAtlasProgress.setState({ progress: initialProgress() });
    const summary = pathSummary();

    expect(summary.level).toBe(1);
    expect(summary.xp).toBe(0);
    expect(summary.streakDays).toBe(0);
    expect(summary.completedCount).toBe(0);
    expect(summary.totalCount).toBe(atlasCurriculum.lessons.length);
  });
});
