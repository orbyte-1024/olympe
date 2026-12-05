import type { AtlasLesson, AtlasTrack } from "@olympe/contracts";

/**
 * Seed tracks and lessons.
 *
 * Three tracks are seeded (greetings, daily life, emergencies). The
 * "alphabet" category exists in the schema but ships no track yet, so the
 * learning path stays small and reviewable.
 *
 * The path is linear across tracks: the first lesson of a track unlocks once
 * the last lesson of the previous track is completed, except for the very
 * first lesson which is always open.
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
];

export const seedLessons: AtlasLesson[] = [
  {
    id: "lesson-greetings-1",
    trackId: "track-greetings",
    order: 1,
    title: { en: "First words", fr: "Premiers mots", mg: "Tenin'ny voalohany" },
    signIds: ["sign-hello", "sign-thank-you", "sign-goodbye"],
    exerciseIds: ["ex-hello-recognition", "ex-thank-you-word"],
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
];
