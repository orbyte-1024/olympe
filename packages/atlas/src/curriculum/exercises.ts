import type {
  AtlasExercise,
  AtlasExerciseChoice,
  AtlasExerciseType,
  LocalizedText,
  SignItem,
} from "@olympe/contracts";
import { seedSigns } from "./signs";
import { malagasyWikisigns } from "./malagasy-wikisigns";

const signsById = new Map<string, SignItem>([
  ...seedSigns.map((sign) => [sign.id, sign] as [string, SignItem]),
  ...malagasyWikisigns.map((sign) => [sign.id, sign] as [string, SignItem]),
]);

function sign(signId: string): SignItem {
  const found = signsById.get(signId);
  if (found === undefined) {
    throw new Error(`Unknown seed sign "${signId}".`);
  }
  return found;
}

/** Instruction shown above each exercise, one per exercise type. */
const PROMPTS: Record<AtlasExerciseType, LocalizedText> = {
  "video-recognition": {
    en: "Watch the sign. Which word does it express?",
    fr: "Regardez le signe. Quel mot exprime-t-il ?",
    mg: "Jereo ny famantarana. Inona ny teny ampiasaina aminy?",
  },
  "sign-to-word": {
    en: "Which word does this sign express?",
    fr: "Quel mot exprime ce signe ?",
    mg: "Inona ny teny ampiasaina amin'ity famantarana ity?",
  },
  "word-to-sign": {
    en: "Which sign expresses this word?",
    fr: "Quel signe exprime ce mot ?",
    mg: "Inona ny famantarana mampiseho ity teny ity?",
  },
  "match-pairs": {
    en: "Match each sign demonstration to its word.",
    fr: "Associez chaque démonstration de signe à son mot.",
    mg: "Ampifandraiso amin'ny teny mifanaraka aminy ny fampisehoana tsirairay.",
  },
};

/**
 * Builds the four choices of an exercise.
 *
 * The correct answer is always the first choice; the lesson player shuffles
 * them at display time so the position never leaks the answer.
 */
function buildChoices(
  exerciseId: string,
  correctSignId: string,
  distractorSignIds: readonly string[],
  mode: "word" | "sign",
): AtlasExerciseChoice[] {
  return [correctSignId, ...distractorSignIds].map((signId, index) => {
    const choice: AtlasExerciseChoice = {
      id: `${exerciseId}-choice-${index + 1}`,
      label: sign(signId).translations,
    };
    return mode === "sign" ? { ...choice, signId } : choice;
  });
}

type ExerciseSeed = {
  id: string;
  lessonId: string;
  type: Exclude<AtlasExerciseType, "match-pairs">;
  signId: string;
  distractors: readonly string[];
  mode: "word" | "sign";
};

const EXERCISE_SEEDS: readonly ExerciseSeed[] = [
  // Greetings, part 1.
  {
    id: "ex-hello-recognition",
    lessonId: "lesson-greetings-1",
    type: "video-recognition",
    signId: "sign-hello",
    distractors: ["sign-water", "sign-danger", "sign-family"],
    mode: "word",
  },
  {
    id: "ex-thank-you-word",
    lessonId: "lesson-greetings-1",
    type: "sign-to-word",
    signId: "sign-thank-you",
    distractors: ["sign-goodbye", "sign-food", "sign-doctor"],
    mode: "word",
  },
  // Greetings, part 2.
  {
    id: "ex-please-sign",
    lessonId: "lesson-greetings-2",
    type: "word-to-sign",
    signId: "sign-please",
    distractors: ["sign-sorry", "sign-hello", "sign-goodbye"],
    mode: "sign",
  },
  {
    id: "ex-sorry-recognition",
    lessonId: "lesson-greetings-2",
    type: "video-recognition",
    signId: "sign-sorry",
    distractors: ["sign-please", "sign-home", "sign-hospital"],
    mode: "word",
  },
  // Daily life, part 1.
  {
    id: "ex-water-word",
    lessonId: "lesson-daily-1",
    type: "sign-to-word",
    signId: "sign-water",
    distractors: ["sign-food", "sign-help", "sign-friend"],
    mode: "word",
  },
  {
    id: "ex-food-recognition",
    lessonId: "lesson-daily-1",
    type: "video-recognition",
    signId: "sign-food",
    distractors: ["sign-water", "sign-ambulance", "sign-please"],
    mode: "word",
  },
  // Daily life, part 2.
  {
    id: "ex-home-sign",
    lessonId: "lesson-daily-2",
    type: "word-to-sign",
    signId: "sign-home",
    distractors: ["sign-family", "sign-water", "sign-food"],
    mode: "sign",
  },
  {
    id: "ex-family-word",
    lessonId: "lesson-daily-2",
    type: "sign-to-word",
    signId: "sign-family",
    distractors: ["sign-friend", "sign-danger", "sign-hello"],
    mode: "word",
  },
  // Emergencies, part 1.
  {
    id: "ex-help-recognition",
    lessonId: "lesson-emergencies-1",
    type: "video-recognition",
    signId: "sign-help",
    distractors: ["sign-doctor", "sign-water", "sign-sorry"],
    mode: "word",
  },
  {
    id: "ex-doctor-word",
    lessonId: "lesson-emergencies-1",
    type: "sign-to-word",
    signId: "sign-doctor",
    distractors: ["sign-hospital", "sign-family", "sign-goodbye"],
    mode: "word",
  },
  // Emergencies, part 2.
  {
    id: "ex-danger-recognition",
    lessonId: "lesson-emergencies-2",
    type: "video-recognition",
    signId: "sign-danger",
    distractors: ["sign-help", "sign-home", "sign-thank-you"],
    mode: "word",
  },
  {
    id: "ex-ambulance-sign",
    lessonId: "lesson-emergencies-2",
    type: "word-to-sign",
    signId: "sign-ambulance",
    distractors: ["sign-hospital", "sign-help", "sign-doctor"],
    mode: "sign",
  },
  // Alphabet draft placeholders.
  {
    id: "ex-letter-a",
    lessonId: "lesson-alphabet-1",
    type: "sign-to-word",
    signId: "sign-letter-a",
    distractors: ["sign-letter-b", "sign-letter-c", "sign-hello"],
    mode: "word",
  },
  {
    id: "ex-letter-b",
    lessonId: "lesson-alphabet-1",
    type: "sign-to-word",
    signId: "sign-letter-b",
    distractors: ["sign-letter-a", "sign-letter-c", "sign-goodbye"],
    mode: "word",
  },
  {
    id: "ex-letter-c",
    lessonId: "lesson-alphabet-1",
    type: "sign-to-word",
    signId: "sign-letter-c",
    distractors: ["sign-letter-a", "sign-letter-b", "sign-thank-you"],
    mode: "word",
  },
];

/** Choice-based exercises seeded for the first iteration. */
const choiceExercises: AtlasExercise[] = EXERCISE_SEEDS.map((seed) => ({
  id: seed.id,
  lessonId: seed.lessonId,
  type: seed.type,
  prompt: PROMPTS[seed.type],
  signId: seed.signId,
  choices: buildChoices(seed.id, seed.signId, seed.distractors, seed.mode),
  correctChoiceId: `${seed.id}-choice-1`,
  // The media shown is the sign media, so its alt text is the right
  // text alternative for this exercise.
  textAlternative: sign(seed.signId).media.alt,
}));

const greetingMatchPairs: AtlasExercise = {
  id: "ex-greetings-match",
  lessonId: "lesson-greetings-1",
  type: "match-pairs",
  prompt: PROMPTS["match-pairs"],
  pairs: ["sign-hello", "sign-goodbye"].map((signId, index) => {
    const item = sign(signId);
    return {
      id: `ex-greetings-match-pair-${index + 1}`,
      media: item.media,
      label: item.translations,
    };
  }),
};

const malagasyLessonSignIds = chunk(
  malagasyWikisigns.map((sign) => sign.id),
  20,
);

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export const malagasyExercises: AtlasExercise[] = malagasyLessonSignIds.map(
  (signIds, index) => {
    const order = index + 1;
    const lessonId = `lesson-malagasy-${order}`;
    const signId = signIds[0]!;
    const allSignIds = malagasyWikisigns.map((sign) => sign.id);
    const distractors = allSignIds
      .filter((id) => id !== signId && !signIds.includes(id))
      .slice(0, 3);

    return {
      id: `ex-malagasy-${order}`,
      lessonId,
      type: "video-recognition",
      signId,
      prompt: PROMPTS["video-recognition"],
      choices: buildChoices(`ex-malagasy-${order}`, signId, distractors, "word"),
      correctChoiceId: `ex-malagasy-${order}-choice-1`,
      textAlternative: sign(signId).media.alt,
    };
  },
);

/** Seed exercises cover all choice formats, pair matching and alphabet placeholders. */
export const seedExercises: AtlasExercise[] = [
  ...choiceExercises,
  greetingMatchPairs,
  ...malagasyExercises,
];
