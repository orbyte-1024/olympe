import { describe, expect, it } from "vitest";
import {
  advanceExercise,
  advanceStudy,
  answerExercise,
  createLessonSession,
  currentAnswer,
  isComplete,
  revealSign,
  sessionScore,
  type LessonSession,
} from "./lesson-session";

describe("createLessonSession", () => {
  it("starts on the study screen with no answer", () => {
    const session = createLessonSession("lesson-greetings-1");
    expect(session).toEqual({
      lessonId: "lesson-greetings-1",
      phase: "study",
      studyIndex: 0,
      exerciseIndex: 0,
      answers: [],
      revealedSignIds: [],
    });
  });
});

describe("revealSign", () => {
  it("records a revealed sign", () => {
    const session = revealSign(createLessonSession("lesson-a"), "sign-hello");
    expect(session.revealedSignIds).toEqual(["sign-hello"]);
  });

  it("is idempotent", () => {
    const once = revealSign(createLessonSession("lesson-a"), "sign-hello");
    const twice = revealSign(once, "sign-hello");
    expect(twice).toEqual(once);
  });

  it("does not mutate the input session", () => {
    const before = createLessonSession("lesson-a");
    revealSign(before, "sign-hello");
    expect(before.revealedSignIds).toEqual([]);
  });
});

describe("answerExercise", () => {
  it("records answers in lesson order", () => {
    let session = createLessonSession("lesson-a");
    session = answerExercise(session, "ex-1", "choice-a", true);
    session = answerExercise(session, "ex-2", "choice-b", false);
    expect(session.answers).toEqual([
      { exerciseId: "ex-1", choiceId: "choice-a", correct: true },
      { exerciseId: "ex-2", choiceId: "choice-b", correct: false },
    ]);
  });

  it("keeps the first attempt when the learner retries", () => {
    let session = createLessonSession("lesson-a");
    session = answerExercise(session, "ex-1", "choice-a", false);
    session = answerExercise(session, "ex-1", "choice-b", true);
    expect(session.answers).toEqual([
      { exerciseId: "ex-1", choiceId: "choice-a", correct: false },
    ]);
  });

  it("does not mutate the input session", () => {
    const before = createLessonSession("lesson-a");
    answerExercise(before, "ex-1", "choice-a", true);
    expect(before.answers).toEqual([]);
  });

  it("exposes the answer of the current exercise", () => {
    let session = createLessonSession("lesson-a");
    expect(currentAnswer(session)).toBeUndefined();
    session = answerExercise(session, "ex-1", "choice-a", true);
    expect(currentAnswer(session)).toEqual({
      exerciseId: "ex-1",
      choiceId: "choice-a",
      correct: true,
    });
  });
});

describe("advanceStudy", () => {
  it("walks through every sign before the exercises", () => {
    let session = createLessonSession("lesson-a");
    session = advanceStudy(session, 3);
    expect(session.phase).toBe("study");
    expect(session.studyIndex).toBe(1);
    session = advanceStudy(session, 3);
    expect(session.phase).toBe("study");
    expect(session.studyIndex).toBe(2);
    session = advanceStudy(session, 3);
    expect(session.phase).toBe("exercises");
    expect(session.exerciseIndex).toBe(0);
  });

  it("opens the exercises right away for a single sign lesson", () => {
    const session = advanceStudy(createLessonSession("lesson-a"), 1);
    expect(session.phase).toBe("exercises");
  });

  it("ignores calls outside the study phase", () => {
    const session = advanceStudy(
      { ...createLessonSession("lesson-a"), phase: "exercises" },
      3,
    );
    expect(session.phase).toBe("exercises");
    expect(session.exerciseIndex).toBe(0);
  });
});

describe("advanceExercise", () => {
  it("walks through every exercise before the summary", () => {
    let session: LessonSession = {
      ...createLessonSession("lesson-a"),
      phase: "exercises",
    };
    session = advanceExercise(session, 2);
    expect(session.phase).toBe("exercises");
    expect(session.exerciseIndex).toBe(1);
    session = advanceExercise(session, 2);
    expect(session.phase).toBe("summary");
  });

  it("ignores calls outside the exercise phase", () => {
    const session = advanceExercise(createLessonSession("lesson-a"), 2);
    expect(session.phase).toBe("study");
  });
});

describe("sessionScore", () => {
  it("counts correct first attempts over answered exercises", () => {
    let session = createLessonSession("lesson-a");
    session = answerExercise(session, "ex-1", "choice-a", true);
    session = answerExercise(session, "ex-2", "choice-b", false);
    session = answerExercise(session, "ex-3", "choice-c", true);
    expect(sessionScore(session)).toEqual({ correct: 2, total: 3 });
  });

  it("is zero before any answer", () => {
    expect(sessionScore(createLessonSession("lesson-a"))).toEqual({
      correct: 0,
      total: 0,
    });
  });
});

describe("isComplete", () => {
  it("requires the summary phase and one answer per exercise", () => {
    let session = createLessonSession("lesson-a");
    session = answerExercise(session, "ex-1", "choice-a", true);
    expect(isComplete(session, 1)).toBe(false);

    session = { ...session, phase: "summary" };
    expect(isComplete(session, 1)).toBe(true);
    expect(isComplete(session, 2)).toBe(false);
  });
});
