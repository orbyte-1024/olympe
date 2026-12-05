import type {
  AtlasExercise,
  AtlasExerciseChoice,
  AtlasExerciseType,
  LocalizedText,
  SignItem,
} from "@olympe/contracts";
import { seedSigns } from "./signs";

const signsById = new Map<string, SignItem>(seedSigns.map((sign) => [sign.id, sign]));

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
  type: AtlasExerciseType;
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
];

/** Seed exercises covering the three exercise types of the first iteration. */
export const seedExercises: AtlasExercise[] = EXERCISE_SEEDS.map((seed) => ({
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
