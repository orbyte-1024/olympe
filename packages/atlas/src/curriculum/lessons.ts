import type { AtlasLesson, AtlasTrack } from "@olympe/contracts";
import { malagasySignItems } from "./malagasy-wikisigns";

const MALAGASY_SIGNS_PER_LESSON = 20;

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

const malagasyLessonSignIds = chunk(
  malagasySignItems.map((sign) => sign.id),
  MALAGASY_SIGNS_PER_LESSON,
);

export const malagasyLessons: AtlasLesson[] = malagasyLessonSignIds.map(
  (signIds, index) => {
    const order = index + 1;
    return {
      id: `lesson-malagasy-${order}`,
      trackId: "track-malagasy-dictionary",
      order,
      title: {
        en: `Malagasy Signs ${order}`,
        fr: `Signes malgaches ${order}`,
        mg: `Famantarana malagasy ${order}`,
      },
      signIds,
      exerciseIds: [`ex-malagasy-${order}`],
      unlockRule:
        order === 1
          ? { type: "start" }
          : {
              type: "lesson-completed",
              lessonId: `lesson-malagasy-${order - 1}`,
            },
    };
  },
);

/**
 * Seed tracks and lessons.
 *
 * Five tracks are seeded: greetings, daily life, emergencies, an alphabet
 * introduction with draft-only letter placeholders, and the Malagasy
 * Wikisigns dictionary split into lessons of twenty signs each.
 *
 * The path is linear across tracks: the first lesson of a track unlocks once
 * the last lesson of the previous track is completed, except for two starter
 * lessons: the first seed lesson and the first dictionary lesson.
 */
export const seedTracks: AtlasTrack[] = [
  {
    id: "track-greetings",
    category: "greetings",
    order: 1,
    title: { en: "Greetings", fr: "Salutations", mg: "Fampidirana" },
    description: {
      en: "Say hello, thank someone and greet a person you meet.",
      fr: "Dire bonjour, remercier quelqu'un et saluter une personne que l'on croise.",
      mg: "Manao ahoana, misaotra olona ary manao fampidirana amin'ny olona hitana.",
    },
    lessonIds: ["lesson-greetings-1", "lesson-greetings-2"],
  },
  {
    id: "track-daily-life",
    category: "daily-life",
    order: 2,
    title: { en: "Daily life", fr: "Vie quotidienne", mg: "Fiainana andavanandro" },
    description: {
      en: "Ask for water or food and talk about the people around you.",
      fr: "Demander de l'eau ou à manger et parler des personnes qui vous entourent.",
      mg: "Manontany rano na siofana ary miresaka momba ny olona manodidina anao.",
    },
    lessonIds: ["lesson-daily-1", "lesson-daily-2"],
  },
  {
    id: "track-emergencies",
    category: "emergencies",
    order: 3,
    title: { en: "Emergencies", fr: "Urgences", mg: "Tolona" },
    description: {
      en: "Ask for help and name the places and people that keep you safe.",
      fr: "Demander de l'aide et nommer les lieux et les personnes qui vous protègent.",
      mg: "Mangataka fanampiana ary ilazana ny toerana sy ny olaina manampy anao.",
    },
    lessonIds: ["lesson-emergencies-1", "lesson-emergencies-2"],
  },
  {
    id: "track-alphabet",
    category: "alphabet",
    order: 4,
    title: { en: "Alphabet", fr: "Alphabet", mg: "Abidy" },
    description: {
      en: "Explore three draft letter placeholders while the sign language is being selected.",
      fr: "Découvrez trois placeholders de lettres en attendant le choix de la langue des signes.",
      mg: "Hijery santionan-litera telo mandra-pisafidianana ny tenin'ny tanana.",
    },
    lessonIds: ["lesson-alphabet-1"],
  },
  {
    id: "track-malagasy-dictionary",
    category: "greetings",
    order: 5,
    title: {
      en: "Malagasy Dictionary",
      fr: "Dictionnaire malgache",
      mg: "Dikisionar'i malagasy",
    },
    description: {
      en: "Browse signs from the Malagasy Wikisigns dictionary (CC BY-SA 4.0).",
      fr: "Parcourez les signes du dictionnaire Wikisigns malgache (CC BY-SA 4.0).",
      mg: "Hijery ny famantarana amin'ny Dikisonin'ny Wikisigns malagasy (CC BY-SA 4.0).",
    },
    lessonIds: malagasyLessons.map((lesson) => lesson.id),
  },
];

export const seedLessons: AtlasLesson[] = [
  {
    id: "lesson-greetings-1",
    trackId: "track-greetings",
    order: 1,
    title: { en: "First words", fr: "Premiers mots", mg: "Tenin'ny voalohany" },
    signIds: ["sign-hello", "sign-thank-you", "sign-goodbye"],
    exerciseIds: [
      "ex-hello-recognition",
      "ex-thank-you-word",
      "ex-greetings-match",
    ],
    unlockRule: { type: "start" },
  },
  {
    id: "lesson-greetings-2",
    trackId: "track-greetings",
    order: 2,
    title: { en: "Being polite", fr: "La politesse", mg: "Ny fomba tsara" },
    signIds: ["sign-please", "sign-sorry"],
    exerciseIds: ["ex-please-sign", "ex-sorry-recognition"],
    unlockRule: { type: "lesson-completed", lessonId: "lesson-greetings-1" },
  },
  {
    id: "lesson-daily-1",
    trackId: "track-daily-life",
    order: 1,
    title: { en: "At the table", fr: "À table", mg: "Ao amin'ny ambaranona" },
    signIds: ["sign-water", "sign-food", "sign-home"],
    exerciseIds: ["ex-water-word", "ex-food-recognition"],
    unlockRule: { type: "lesson-completed", lessonId: "lesson-greetings-2" },
  },
  {
    id: "lesson-daily-2",
    trackId: "track-daily-life",
    order: 2,
    title: { en: "People I know", fr: "Les gens que je connais", mg: "Ny olona fantatro" },
    signIds: ["sign-family", "sign-friend"],
    exerciseIds: ["ex-home-sign", "ex-family-word"],
    unlockRule: { type: "lesson-completed", lessonId: "lesson-daily-1" },
  },
  {
    id: "lesson-emergencies-1",
    trackId: "track-emergencies",
    order: 1,
    title: { en: "Asking for help", fr: "Demander de l'aide", mg: "Mangataka fanampiana" },
    signIds: ["sign-help", "sign-doctor"],
    exerciseIds: ["ex-help-recognition", "ex-doctor-word"],
    unlockRule: { type: "lesson-completed", lessonId: "lesson-daily-2" },
  },
  {
    id: "lesson-emergencies-2",
    trackId: "track-emergencies",
    order: 2,
    title: { en: "Staying safe", fr: "Rester en sécurité", mg: "Fiarovana" },
    signIds: ["sign-danger", "sign-hospital", "sign-ambulance"],
    exerciseIds: ["ex-danger-recognition", "ex-ambulance-sign"],
    unlockRule: { type: "min-mastery", lessonId: "lesson-emergencies-1", minMastery: 0.6 },
  },
  {
    id: "lesson-alphabet-1",
    trackId: "track-alphabet",
    order: 1,
    title: { en: "Letters A to C", fr: "Lettres A à C", mg: "Litera A hatramin'ny C" },
    signIds: ["sign-letter-a", "sign-letter-b", "sign-letter-c"],
    exerciseIds: ["ex-letter-a", "ex-letter-b", "ex-letter-c"],
    unlockRule: { type: "lesson-completed", lessonId: "lesson-emergencies-2" },
  },
  ...malagasyLessons,
];
