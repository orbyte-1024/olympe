import {
  atlasCurriculum,
  answerExercise,
  createLessonSession,
  initialProgress,
} from '@olympe/atlas';
import { describe, expect, it, vi } from 'vitest';

import { hydrateStoredValue } from './atlas-progress';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
  },
}));

describe('hydrateStoredValue', () => {
  it('restores the same lesson step and saved answers after app restart', () => {
    const lesson = atlasCurriculum.lessons[0];
    const exerciseId = lesson?.exerciseIds[0];
    if (lesson === undefined || exerciseId === undefined) {
      throw new Error('The seed curriculum must include a lesson and exercise.');
    }

    const session = answerExercise(
      {
        ...createLessonSession(lesson.id),
        phase: 'exercises',
        studyIndex: 2,
        exerciseIndex: 0,
        revealedSignIds: ['sign-hello'],
      },
      exerciseId,
      'saved-choice',
      false,
    );
    const restored = hydrateStoredValue({
      state: {
        progress: initialProgress(),
        session,
        lastCompletion: null,
      },
      version: 1,
    });

    expect(restored?.session).toEqual(session);
    expect(restored?.session?.answers[0]).toEqual(session.answers[0]);
  });
});
