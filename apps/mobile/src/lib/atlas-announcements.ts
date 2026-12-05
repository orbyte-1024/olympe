import type { AtlasLocale, AtlasLesson } from '@olympe/contracts';
import type { LessonSession } from '@olympe/atlas';

import { atlasCurriculum } from '@olympe/atlas';
import { atlasMessage } from './atlas-i18n';

type AnswerOverride = {
  exerciseId: string;
  correct: boolean;
} | null;

export function getAtlasStepAnnouncement(
  session: LessonSession,
  lesson: AtlasLesson,
  locale: AtlasLocale,
  answerOverride: AnswerOverride = null,
  matchFeedback: string | null = null,
): string | null {
  if (session.phase === 'summary') return atlasMessage(locale, 'summary.title');

  if (session.phase === 'study') {
    const signId = lesson.signIds[session.studyIndex];
    const sign = atlasCurriculum.signs.find((item) => item.id === signId);
    if (sign === undefined) return null;
    return `${atlasMessage(locale, 'lesson.signPosition', {
      current: session.studyIndex + 1,
      total: lesson.signIds.length,
    })}: ${sign.translations[locale]}`;
  }

  if (matchFeedback !== null) return matchFeedback;

  const exerciseId = lesson.exerciseIds[session.exerciseIndex];
  const exercise = atlasCurriculum.exercises.find(
    (item) => item.id === exerciseId,
  );
  if (exercise === undefined) return null;

  const answer =
    answerOverride?.exerciseId === exercise.id
      ? answerOverride
      : session.answers.find((item) => item.exerciseId === exercise.id);
  if (answer !== undefined) {
    return atlasMessage(
      locale,
      answer.correct ? 'exercises.correct' : 'exercises.incorrect',
    );
  }

  return exercise.prompt[locale];
}
