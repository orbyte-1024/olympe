/**
 * Lesson session state machine.
 *
 * A session walks a lesson through three phases: study (signs revealed one by
 * one on click), exercises (one question at a time with immediate feedback)
 * and summary (XP, streak and reviews). Every function is pure: it returns a
 * new session and never mutates its input, so the same logic can drive the web
 * player, the mobile player and local persistence alike.
 */

export type LessonSessionPhase = "study" | "exercises" | "summary";

/** First attempt recorded for one exercise. Retries never change it. */
export type LessonAnswer = {
  exerciseId: string;
  choiceId: string;
  correct: boolean;
};

export type LessonSession = {
  lessonId: string;
  phase: LessonSessionPhase;
  /** Index of the sign being studied while the phase is "study". */
  studyIndex: number;
  /** Index of the current exercise while the phase is "exercises". */
  exerciseIndex: number;
  /** One entry per answered exercise, in lesson order. */
  answers: LessonAnswer[];
  /** Signs the learner already revealed on the study screen. */
  revealedSignIds: string[];
};

/** Opens a fresh session for a lesson, starting on the study screen. */
export function createLessonSession(lessonId: string): LessonSession {
  return {
    lessonId,
    phase: "study",
    studyIndex: 0,
    exerciseIndex: 0,
    answers: [],
    revealedSignIds: [],
  };
}

/** Marks a sign as revealed. Revealing the same sign twice is a no-op. */
export function revealSign(session: LessonSession, signId: string): LessonSession {
  if (session.revealedSignIds.includes(signId)) {
    return session;
  }
  return { ...session, revealedSignIds: [...session.revealedSignIds, signId] };
}

/**
 * Records the first attempt for an exercise.
 *
 * Only the first answer counts: a later retry keeps the original choice and
 * correctness, so the score and the XP always reflect the first reaction.
 */
export function answerExercise(
  session: LessonSession,
  exerciseId: string,
  choiceId: string,
  correct: boolean,
): LessonSession {
  if (session.answers.some((answer) => answer.exerciseId === exerciseId)) {
    return session;
  }
  return {
    ...session,
    answers: [...session.answers, { exerciseId, choiceId, correct }],
  };
}

/** The answer already recorded for the current exercise, if any. */
export function currentAnswer(session: LessonSession): LessonAnswer | undefined {
  return session.answers[session.exerciseIndex];
}

/**
 * Moves the study phase to the next sign, or opens the exercises once the
 * last sign has been studied.
 */
export function advanceStudy(session: LessonSession, signCount: number): LessonSession {
  if (session.phase !== "study") {
    return session;
  }
  if (session.studyIndex + 1 < signCount) {
    return { ...session, studyIndex: session.studyIndex + 1 };
  }
  return { ...session, phase: "exercises", exerciseIndex: 0 };
}

/**
 * Moves to the next exercise, or opens the summary once the last exercise has
 * been answered and continued.
 */
export function advanceExercise(
  session: LessonSession,
  exerciseCount: number,
): LessonSession {
  if (session.phase !== "exercises") {
    return session;
  }
  if (session.exerciseIndex + 1 < exerciseCount) {
    return { ...session, exerciseIndex: session.exerciseIndex + 1 };
  }
  return { ...session, phase: "summary" };
}

/** Score of the session: correct first attempts over answered exercises. */
export function sessionScore(session: LessonSession): {
  correct: number;
  total: number;
} {
  let correct = 0;
  for (const answer of session.answers) {
    if (answer.correct) {
      correct += 1;
    }
  }
  return { correct, total: session.answers.length };
}

/** Whether the learner finished every exercise of the lesson. */
export function isComplete(session: LessonSession, exerciseCount: number): boolean {
  return session.phase === "summary" && session.answers.length >= exerciseCount;
}
