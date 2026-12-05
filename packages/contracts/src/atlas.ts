import { z } from "zod";

/**
 * Locales supported by the Atlas module. The same triple is used by the web
 * app, the mobile app and the API so a single dataset can serve all of them.
 */
export const ATLAS_LOCALES = ["en", "fr", "mg"] as const;

export const atlasLocaleSchema = z.enum(ATLAS_LOCALES);
export type AtlasLocale = z.infer<typeof atlasLocaleSchema>;

/** Every user facing string of the curriculum is provided in all locales. */
export const localizedTextSchema = z.object({
  en: z.string().min(1),
  fr: z.string().min(1),
  mg: z.string().min(1),
});
export type LocalizedText = z.infer<typeof localizedTextSchema>;

/** The four learning tracks of the Atlas curriculum. */
export const signCategorySchema = z.enum([
  "alphabet",
  "greetings",
  "emergencies",
  "daily-life",
]);
export type SignCategory = z.infer<typeof signCategorySchema>;

/** 1 is easiest, 3 is hardest. Drives XP rewards. */
export const signDifficultySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export type SignDifficulty = z.infer<typeof signDifficultySchema>;

/** ISO 639-3 language identifiers are three lowercase letters. */
export const signLanguageCodeSchema = z
  .string()
  .regex(/^[a-z]{3}$/, "Expected a three-letter ISO 639-3 code.");
export type SignLanguageCode = z.infer<typeof signLanguageCodeSchema>;

export const signMovementTypeSchema = z.enum(["static", "dynamic"]);
export type SignMovementType = z.infer<typeof signMovementTypeSchema>;

export const mediaKindSchema = z.enum(["image", "video", "gif"]);
export type MediaKind = z.infer<typeof mediaKindSchema>;

export const secondAngleSchema = z.object({
  kind: mediaKindSchema,
  src: z.string().min(1),
});
export type SecondAngle = z.infer<typeof secondAngleSchema>;

/**
 * A media reference for one sign.
 *
 * `alt` and `captions` are mandatory: a sign must stay understandable for
 * screen reader users and on a silent or slow connection. `placeholder` marks
 * assets that are not real footage yet, so they can be swapped later without
 * touching the schema.
 */
export const mediaSourceSchema = z.object({
  kind: mediaKindSchema,
  src: z.string().min(1),
  alt: localizedTextSchema,
  captions: localizedTextSchema,
  placeholder: z.boolean(),
  /** Whether the asset is meant to loop (videos and gifs). */
  loop: z.boolean(),
  /** Whether a slowed down playback can be offered to the learner. */
  slowMotionAvailable: z.boolean(),
  /** Optional second camera angle of the same sign. */
  secondAngle: secondAngleSchema.optional(),
});
export type MediaSource = z.infer<typeof mediaSourceSchema>;

/**
 * One sign of the curriculum.
 *
 * A sign is only allowed to reach production when `validatedBySigner` is true
 * and `status` is "validated"; see `selectProductionSigns` in `@olympe/atlas`.
 */
export const signItemSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    category: signCategorySchema,
    signLanguage: signLanguageCodeSchema,
    movementType: signMovementTypeSchema,
    difficulty: signDifficultySchema,
    /** Short label of the sign, per locale. */
    translations: localizedTextSchema,
    /**
     * Step by step description of the hand and face movement, per locale.
     * Written for screen readers and for learners who cannot see the media.
     */
    gestureDescription: localizedTextSchema,
    media: mediaSourceSchema,
    /** True only once a fluent signer reviewed the entry. */
    validatedBySigner: z.boolean(),
    status: z.enum(["draft", "validated"]),
  })
  .superRefine((sign, ctx) => {
    if (
      sign.movementType === "dynamic" &&
      sign.media.kind !== "video" &&
      sign.media.kind !== "gif"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["media", "kind"],
        message: "A dynamic sign requires video or gif media.",
      });
    }
    if (sign.difficulty === 3 && sign.media.kind !== "video") {
      ctx.addIssue({
        code: "custom",
        path: ["media", "kind"],
        message: "A difficulty 3 sign requires video media.",
      });
    }
    if (sign.difficulty === 3 && sign.media.secondAngle?.kind !== undefined &&
      sign.media.secondAngle.kind !== "video"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["media", "secondAngle", "kind"],
        message: "A difficulty 3 sign requires video for its second angle.",
      });
    }
    if (sign.status === "validated" && !sign.validatedBySigner) {
      ctx.addIssue({
        code: "custom",
        path: ["validatedBySigner"],
        message: "A sign marked as validated must be validated by a signer.",
      });
    }
    if (sign.status === "draft" && sign.validatedBySigner) {
      ctx.addIssue({
        code: "custom",
        path: ["status"],
        message: "A sign validated by a signer must be marked as validated.",
      });
    }
  });
export type SignItem = z.infer<typeof signItemSchema>;

/** Exercise formats supported by the Atlas lesson player. */
export const atlasExerciseTypeSchema = z.enum([
  /** Recognise the sign shown in a video or image among several words. */
  "video-recognition",
  /** Translate a shown sign into a word. */
  "sign-to-word",
  /** Pick the sign that matches a shown word. */
  "word-to-sign",
  /** Match each sign demonstration to its translated word. */
  "match-pairs",
]);
export type AtlasExerciseType = z.infer<typeof atlasExerciseTypeSchema>;

const choiceExerciseTypeSchema = z.enum([
  "video-recognition",
  "sign-to-word",
  "word-to-sign",
]);

export const atlasExerciseChoiceSchema = z.object({
  id: z.string().min(1),
  label: localizedTextSchema,
  /** Set when the choice itself is a sign, as in "word-to-sign". */
  signId: z.string().min(1).optional(),
});
export type AtlasExerciseChoice = z.infer<typeof atlasExerciseChoiceSchema>;

export const atlasChoiceExerciseSchema = z
  .object({
    id: z.string().min(1),
    lessonId: z.string().min(1),
    type: choiceExerciseTypeSchema,
    /** Instruction shown above the exercise, per locale. */
    prompt: localizedTextSchema,
    /** The sign the exercise is about. */
    signId: z.string().min(1),
    choices: z.array(atlasExerciseChoiceSchema).min(2),
    correctChoiceId: z.string().min(1),
    /**
     * Text alternative describing the sign media. Required so the exercise
     * never depends on sight or sound alone.
     */
    textAlternative: localizedTextSchema,
  })
  .superRefine((exercise, ctx) => {
    const choiceIds = new Set<string>();
    for (const [index, choice] of exercise.choices.entries()) {
      if (choiceIds.has(choice.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "id"],
          message: `Duplicate choice id "${choice.id}" in exercise "${exercise.id}".`,
        });
      }
      choiceIds.add(choice.id);

      if (exercise.type === "word-to-sign" && choice.signId === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "signId"],
          message: `Every choice of a "word-to-sign" exercise must reference a sign (exercise "${exercise.id}").`,
        });
      }
      if (exercise.type !== "word-to-sign" && choice.signId !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "signId"],
          message: `Only "word-to-sign" choices may reference a sign (exercise "${exercise.id}").`,
        });
      }
    }

    if (!choiceIds.has(exercise.correctChoiceId)) {
      ctx.addIssue({
        code: "custom",
        path: ["correctChoiceId"],
        message: `correctChoiceId "${exercise.correctChoiceId}" is not one of the choices of exercise "${exercise.id}".`,
      });
    }

    if (exercise.type === "word-to-sign") {
      const correct = exercise.choices.find(
        (choice) => choice.id === exercise.correctChoiceId,
      );
      if (correct !== undefined && correct.signId !== exercise.signId) {
        ctx.addIssue({
          code: "custom",
          path: ["correctChoiceId"],
          message: `The correct choice of exercise "${exercise.id}" must reference the exercise sign.`,
        });
      }
    }
  });

export const atlasMatchPairSchema = z.strictObject({
  id: z.string().min(1),
  media: mediaSourceSchema,
  label: localizedTextSchema,
});
export type AtlasMatchPair = z.infer<typeof atlasMatchPairSchema>;

export const atlasMatchPairsExerciseSchema = z
  .strictObject({
    id: z.string().min(1),
    lessonId: z.string().min(1),
    type: z.literal("match-pairs"),
    prompt: localizedTextSchema,
    pairs: z.array(atlasMatchPairSchema).min(2),
  })
  .superRefine((exercise, ctx) => {
    const pairIds = new Set<string>();
    for (const [index, pair] of exercise.pairs.entries()) {
      if (pairIds.has(pair.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["pairs", index, "id"],
          message: `Duplicate pair id "${pair.id}" in exercise "${exercise.id}".`,
        });
      }
      pairIds.add(pair.id);
    }
  });
export type AtlasMatchPairsExercise = z.infer<
  typeof atlasMatchPairsExerciseSchema
>;

export const atlasExerciseSchema = z.discriminatedUnion("type", [
  atlasChoiceExerciseSchema,
  atlasMatchPairsExerciseSchema,
]);
export type AtlasExercise = z.infer<typeof atlasExerciseSchema>;

/** How a lesson becomes available to the learner. */
export const atlasUnlockRuleSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  z.object({
    type: z.literal("lesson-completed"),
    lessonId: z.string().min(1),
  }),
  z.object({
    type: z.literal("min-mastery"),
    lessonId: z.string().min(1),
    minMastery: z.number().min(0).max(1),
  }),
]);
export type AtlasUnlockRule = z.infer<typeof atlasUnlockRuleSchema>;

export const atlasLessonSchema = z.object({
  id: z.string().min(1),
  trackId: z.string().min(1),
  /** Position inside the track, starting at 1. */
  order: z.number().int().min(1),
  title: localizedTextSchema,
  signIds: z.array(z.string().min(1)).min(1),
  exerciseIds: z.array(z.string().min(1)).min(1),
  unlockRule: atlasUnlockRuleSchema,
});
export type AtlasLesson = z.infer<typeof atlasLessonSchema>;

export const atlasTrackSchema = z.object({
  id: z.string().min(1),
  category: signCategorySchema,
  /** Position inside the curriculum, starting at 1. */
  order: z.number().int().min(1),
  title: localizedTextSchema,
  description: localizedTextSchema,
  /** Ordered lesson ids of this track. */
  lessonIds: z.array(z.string().min(1)).min(1),
});
export type AtlasTrack = z.infer<typeof atlasTrackSchema>;

/** ISO calendar day, for example "2026-12-05". */
export const isoDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const atlasStreakSchema = z
  .object({
    current: z.number().int().min(0),
    longest: z.number().int().min(0),
    /** Last day a lesson was finished, or null before the first one. */
    lastCompletedDate: isoDaySchema.nullable(),
  })
  .superRefine((streak, ctx) => {
    if (streak.longest < streak.current) {
      ctx.addIssue({
        code: "custom",
        path: ["longest"],
        message: "The longest streak cannot be lower than the current streak.",
      });
    }
  });
export type AtlasStreak = z.infer<typeof atlasStreakSchema>;

/** One sign waiting for a spaced repetition review. */
export const atlasReviewItemSchema = z.object({
  signId: z.string().min(1),
  /** ISO day the sign is due again. */
  dueAt: isoDaySchema,
  intervalDays: z.number().min(0),
  ease: z.number().min(1.3).max(3),
  reps: z.number().int().min(0),
});
export type AtlasReviewItem = z.infer<typeof atlasReviewItemSchema>;

/** Progress of one learner, stored locally first (Zustand persist). */
export const userAtlasProgressSchema = z
  .object({
    xp: z.number().int().min(0),
    level: z.number().int().min(1),
    streak: atlasStreakSchema,
    completedLessonIds: z.array(z.string().min(1)),
    /** Mastery rate per sign, from 0 to 1. */
    mastery: z.record(z.string(), z.number().min(0).max(1)),
    reviewQueue: z.array(atlasReviewItemSchema),
  })
  .superRefine((progress, ctx) => {
    const seen = new Set<string>();
    for (const [index, lessonId] of progress.completedLessonIds.entries()) {
      if (seen.has(lessonId)) {
        ctx.addIssue({
          code: "custom",
          path: ["completedLessonIds", index],
          message: `Duplicate completed lesson id "${lessonId}".`,
        });
      }
      seen.add(lessonId);
    }
  });
export type UserAtlasProgress = z.infer<typeof userAtlasProgressSchema>;

/**
 * A complete curriculum: tracks, lessons, exercises and signs.
 *
 * The super refinement enforces referential integrity so a broken seed can
 * never be loaded by the web app, the mobile app or the API.
 */
export const atlasCurriculumSchema = z
  .object({
    version: z.number().int().min(1),
    tracks: z.array(atlasTrackSchema).min(1),
    lessons: z.array(atlasLessonSchema).min(1),
    exercises: z.array(atlasExerciseSchema).min(1),
    signs: z.array(signItemSchema).min(1),
  })
  .superRefine((curriculum, ctx) => {
    checkUniqueIds(curriculum.tracks, "tracks", ctx);
    checkUniqueIds(curriculum.lessons, "lessons", ctx);
    checkUniqueIds(curriculum.exercises, "exercises", ctx);
    checkUniqueIds(curriculum.signs, "signs", ctx);

    const trackById = new Map(curriculum.tracks.map((track) => [track.id, track]));
    const lessonById = new Map(curriculum.lessons.map((lesson) => [lesson.id, lesson]));
    const signById = new Map(curriculum.signs.map((sign) => [sign.id, sign]));
    const exerciseById = new Map(
      curriculum.exercises.map((exercise) => [exercise.id, exercise]),
    );

    checkTracks(curriculum.tracks, curriculum.lessons, lessonById, ctx);
    checkLessons(
      curriculum.lessons,
      trackById,
      signById,
      exerciseById,
      ctx,
    );
    checkExercises(curriculum.exercises, lessonById, signById, ctx);
    checkEverySignIsTaught(curriculum.lessons, signById, ctx);
  });
export type AtlasCurriculum = z.infer<typeof atlasCurriculumSchema>;

function checkUniqueIds<T extends { id: string }>(
  items: readonly T[],
  path: string,
  ctx: z.RefinementCtx,
): void {
  const seen = new Set<string>();
  for (const [index, item] of items.entries()) {
    if (seen.has(item.id)) {
      ctx.addIssue({
        code: "custom",
        path: [path, index, "id"],
        message: `Duplicate id "${item.id}" in ${path}.`,
      });
    }
    seen.add(item.id);
  }
}

function checkTracks(
  tracks: readonly AtlasTrack[],
  lessons: readonly AtlasLesson[],
  lessonById: Map<string, AtlasLesson>,
  ctx: z.RefinementCtx,
): void {
  const orders = new Set<number>();
  const referencedLessons = new Set<string>();

  for (const [trackIndex, track] of tracks.entries()) {
    if (orders.has(track.order)) {
      ctx.addIssue({
        code: "custom",
        path: ["tracks", trackIndex, "order"],
        message: `Duplicate track order ${track.order}.`,
      });
    }
    orders.add(track.order);

    const seenInTrack = new Set<string>();
    for (const [lessonIndex, lessonId] of track.lessonIds.entries()) {
      const lesson = lessonById.get(lessonId);
      if (lesson === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["tracks", trackIndex, "lessonIds", lessonIndex],
          message: `Track "${track.id}" references unknown lesson "${lessonId}".`,
        });
        continue;
      }
      if (seenInTrack.has(lessonId)) {
        ctx.addIssue({
          code: "custom",
          path: ["tracks", trackIndex, "lessonIds", lessonIndex],
          message: `Track "${track.id}" lists lesson "${lessonId}" twice.`,
        });
      }
      seenInTrack.add(lessonId);
      referencedLessons.add(lessonId);

      if (lesson.trackId !== track.id) {
        ctx.addIssue({
          code: "custom",
          path: ["tracks", trackIndex, "lessonIds", lessonIndex],
          message: `Lesson "${lessonId}" belongs to track "${lesson.trackId}" but is listed in track "${track.id}".`,
        });
      }
      if (lesson.order !== lessonIndex + 1) {
        ctx.addIssue({
          code: "custom",
          path: ["tracks", trackIndex, "lessonIds", lessonIndex],
          message: `Lesson "${lessonId}" has order ${lesson.order} but sits at position ${lessonIndex + 1} of track "${track.id}".`,
        });
      }
    }

    if (track.lessonIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["tracks", trackIndex, "lessonIds"],
        message: `Track "${track.id}" has no lesson.`,
      });
    }
  }

  for (const [lessonIndex, lesson] of lessons.entries()) {
    if (!referencedLessons.has(lesson.id)) {
      ctx.addIssue({
        code: "custom",
        path: ["lessons", lessonIndex, "id"],
        message: `Lesson "${lesson.id}" is not listed by any track.`,
      });
    }
  }
}

function checkLessons(
  lessons: readonly AtlasLesson[],
  trackById: Map<string, AtlasTrack>,
  signById: Map<string, SignItem>,
  exerciseById: Map<string, AtlasExercise>,
  ctx: z.RefinementCtx,
): void {
  const ordersByTrack = new Map<string, Set<number>>();
  for (const [lessonIndex, lesson] of lessons.entries()) {
    if (!trackById.has(lesson.trackId)) {
      ctx.addIssue({
        code: "custom",
        path: ["lessons", lessonIndex, "trackId"],
        message: `Lesson "${lesson.id}" references unknown track "${lesson.trackId}".`,
      });
    }

    const orders = ordersByTrack.get(lesson.trackId) ?? new Set<number>();
    if (orders.has(lesson.order)) {
      ctx.addIssue({
        code: "custom",
        path: ["lessons", lessonIndex, "order"],
        message: `Duplicate order ${lesson.order} in track "${lesson.trackId}".`,
      });
    }
    orders.add(lesson.order);
    ordersByTrack.set(lesson.trackId, orders);

    const seenSigns = new Set<string>();
    for (const [signIndex, signId] of lesson.signIds.entries()) {
      if (!signById.has(signId)) {
        ctx.addIssue({
          code: "custom",
          path: ["lessons", lessonIndex, "signIds", signIndex],
          message: `Lesson "${lesson.id}" references unknown sign "${signId}".`,
        });
      }
      if (seenSigns.has(signId)) {
        ctx.addIssue({
          code: "custom",
          path: ["lessons", lessonIndex, "signIds", signIndex],
          message: `Lesson "${lesson.id}" teaches sign "${signId}" twice.`,
        });
      }
      seenSigns.add(signId);
    }

    const seenExercises = new Set<string>();
    for (const [exerciseIndex, exerciseId] of lesson.exerciseIds.entries()) {
      if (!exerciseById.has(exerciseId)) {
        ctx.addIssue({
          code: "custom",
          path: ["lessons", lessonIndex, "exerciseIds", exerciseIndex],
          message: `Lesson "${lesson.id}" references unknown exercise "${exerciseId}".`,
        });
      }
      if (seenExercises.has(exerciseId)) {
        ctx.addIssue({
          code: "custom",
          path: ["lessons", lessonIndex, "exerciseIds", exerciseIndex],
          message: `Lesson "${lesson.id}" lists exercise "${exerciseId}" twice.`,
        });
      }
      seenExercises.add(exerciseId);
    }

    checkUnlockRule(lesson, lessons, trackById, lessonIndex, ctx);
  }
}

/**
 * A prerequisite must exist and come strictly before the lesson in the global
 * path: earlier in the same track, or in a previous track. This keeps every
 * unlock rule satisfiable by walking the curriculum in order.
 */
function checkUnlockRule(
  lesson: AtlasLesson,
  lessons: readonly AtlasLesson[],
  trackById: Map<string, AtlasTrack>,
  lessonIndex: number,
  ctx: z.RefinementCtx,
): void {
  const rule = lesson.unlockRule;
  if (rule.type === "start") {
    return;
  }

  const prerequisite = lessons.find((item) => item.id === rule.lessonId);
  if (prerequisite === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["lessons", lessonIndex, "unlockRule", "lessonId"],
      message: `Lesson "${lesson.id}" unlocks on unknown lesson "${rule.lessonId}".`,
    });
    return;
  }

  if (prerequisite.id === lesson.id) {
    ctx.addIssue({
      code: "custom",
      path: ["lessons", lessonIndex, "unlockRule", "lessonId"],
      message: `Lesson "${lesson.id}" cannot unlock on itself.`,
    });
    return;
  }

  if (!isEarlierInCurriculum(prerequisite, lesson, trackById)) {
    ctx.addIssue({
      code: "custom",
      path: ["lessons", lessonIndex, "unlockRule", "lessonId"],
      message: `Lesson "${lesson.id}" unlocks on lesson "${prerequisite.id}" that does not come earlier in the curriculum.`,
    });
  }
}

/** Position of a lesson in the global path: track order, then lesson order. */
function lessonPosition(
  lesson: AtlasLesson,
  trackById: Map<string, AtlasTrack>,
): [number, number] {
  const track = trackById.get(lesson.trackId);
  return [track?.order ?? Number.MAX_SAFE_INTEGER, lesson.order];
}

function isEarlierInCurriculum(
  prerequisite: AtlasLesson,
  lesson: AtlasLesson,
  trackById: Map<string, AtlasTrack>,
): boolean {
  const [prereqTrack, prereqLesson] = lessonPosition(prerequisite, trackById);
  const [lessonTrack, lessonOrder] = lessonPosition(lesson, trackById);

  if (prereqTrack !== lessonTrack) {
    return prereqTrack < lessonTrack;
  }
  return prereqLesson < lessonOrder;
}

function checkExercises(
  exercises: readonly AtlasExercise[],
  lessonById: Map<string, AtlasLesson>,
  signById: Map<string, SignItem>,
  ctx: z.RefinementCtx,
): void {
  for (const [exerciseIndex, exercise] of exercises.entries()) {
    const lesson = lessonById.get(exercise.lessonId);
    if (lesson === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["exercises", exerciseIndex, "lessonId"],
        message: `Exercise "${exercise.id}" references unknown lesson "${exercise.lessonId}".`,
      });
    } else if (!lesson.exerciseIds.includes(exercise.id)) {
      ctx.addIssue({
        code: "custom",
        path: ["exercises", exerciseIndex, "id"],
        message: `Exercise "${exercise.id}" is not listed by lesson "${lesson.id}".`,
      });
    }

    if (exercise.type !== "match-pairs") {
      if (!signById.has(exercise.signId)) {
        ctx.addIssue({
          code: "custom",
          path: ["exercises", exerciseIndex, "signId"],
          message: `Exercise "${exercise.id}" references unknown sign "${exercise.signId}".`,
        });
      }

      for (const [choiceIndex, choice] of exercise.choices.entries()) {
        if (choice.signId !== undefined && !signById.has(choice.signId)) {
          ctx.addIssue({
            code: "custom",
            path: ["exercises", exerciseIndex, "choices", choiceIndex, "signId"],
            message: `Choice "${choice.id}" of exercise "${exercise.id}" references unknown sign "${choice.signId}".`,
          });
        }
      }
    }
  }
}

function checkEverySignIsTaught(
  lessons: readonly AtlasLesson[],
  signById: Map<string, SignItem>,
  ctx: z.RefinementCtx,
): void {
  const taught = new Set<string>();
  for (const lesson of lessons) {
    for (const signId of lesson.signIds) {
      taught.add(signId);
    }
  }

  for (const signId of signById.keys()) {
    if (!taught.has(signId)) {
      ctx.addIssue({
        code: "custom",
        path: ["signs"],
        message: `Sign "${signId}" is not taught by any lesson.`,
      });
    }
  }
}
