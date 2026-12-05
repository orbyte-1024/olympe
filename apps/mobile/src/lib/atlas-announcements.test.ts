import {
  atlasCurriculum,
  createLessonSession,
  answerExercise,
  type LessonSession,
} from '@olympe/atlas';
import { describe, expect, it } from 'vitest';

import { getAtlasStepAnnouncement } from './atlas-announcements';

const lesson = atlasCurriculum.lessons.find(
  (item) => item.id === 'lesson-greetings-1',
);

if (lesson === undefined) {
  throw new Error('The seed greetings lesson is required for announcement tests.');
}

describe('getAtlasStepAnnouncement', () => {
  it('announces the current sign and exercise prompt in the selected locale', () => {
    const session = createLessonSession(lesson.id);
    expect(getAtlasStepAnnouncement(session, lesson, 'en')).toContain('Sign 1 of');

    const exerciseSession: LessonSession = {
      ...session,
      phase: 'exercises',
      exerciseIndex: 0,
    };
    const exercise = atlasCurriculum.exercises.find(
      (item) => item.id === lesson.exerciseIds[0],
    );
    expect(exercise).toBeDefined();
    expect(getAtlasStepAnnouncement(exerciseSession, lesson, 'fr')).toBe(
      exercise?.prompt.fr,
    );
  });

  it('announces the answer result and lesson completion', () => {
    const exercise = atlasCurriculum.exercises.find(
      (item) => item.id === lesson.exerciseIds[0],
    );
    if (exercise === undefined) {
      throw new Error('The seed greetings exercise is required for announcement tests.');
    }

    const session: LessonSession = {
      ...createLessonSession(lesson.id),
      phase: 'exercises',
      exerciseIndex: 0,
    };
    const answered = answerExercise(
      session,
      exercise.id,
      'incorrect-answer',
      false,
    );
    expect(getAtlasStepAnnouncement(answered, lesson, 'en')).toBe('Not quite');
    expect(
      getAtlasStepAnnouncement(
        { ...session, phase: 'summary' },
        lesson,
        'mg',
      ),
    ).toBe('Lesona vita!');
  });
});
