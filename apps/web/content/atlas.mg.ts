import type { AtlasMessages } from "./atlas.fr";

// To be proofread by a native Malagasy speaker before release.
const atlas: AtlasMessages = {
  meta: {
    title: "Atlas — Mianatra ny teny sy ny fiteny ampiasaina",
    description:
      "Lalao hamianatra ny teny sy ny fiteny ampiasaina : lesona, fanadinana sy fampandrosoana XP.",
  },
  path: {
    title: "Lalana",
    description: "Mifidiana tohiry ary manarona ny fampandrosoanao, lesona iray isan'ny iray.",
    backHome: "Miverina amin’ny pejy voalohan’i Olympe",
    progressHeading: "Ny fampandrosoanao",
    lessonProgress: "Lesona vita",
    level: "Ambaratonga {level}",
    xp: "{xp} XP",
    streak:
      "{days, plural, =0 {Tsy mbola misy andro fikasam-bavana} one {Andro fikasam-bavana 1} other {Andro fikasam-bavana #}}",
    modulesLabel: "Tohiry sy lesona",
    lessonMeta:
      "{signs, plural, one {famantarana #} other {famantarana #}} · {exercises, plural, one {fanadinana #} other {fanadinana #}}",
    state: {
      locked: "Voararo",
      available: "Avy eo",
      inProgress: "Eo amintsika",
      completed: "Vita",
    },
    lockedHint: "Havita ny lesona teo aloha ianao mba hahafahana manokatra ity.",
    start: "Hanomboka",
    continue: "Hankany",
    replay: "Hiverina amin'ny lesona",
    draftNotice:
      "Ohatra fotsiny : tsy mbola nankafy tamin'ny mpikabary ny famantarana ireo.",
    empty: "Tsy misy lesona eo an-kavina ankehitriny.",
  },
  lesson: {
    back: "Hodidina amin'ny lalana",
    wordLabel: "Teny",
    study: "Hianarana",
    reveal: "Hiseho ny famantarana",
    gestureTitle: "Famintinana ny fihetsika",
    draftBadge: "Takelaka",
    signPosition: "Famantarana {current} amin'ny {total}",
    nextSign: "Famantarana manaraka",
    startExercises: "Hanomboka ny fanadinana",
    progressLabel: "Fampandrosoana lesona",
    heading: "Lesona",
    draftGesturePending:
      "Afenina ny famaritana ny fihetsika mandra-pankatoavan'ny mpanasonia azy.",
  },
  media: {
    placeholderBadge: "Placeholder",
    placeholderNote:
      "Ohatra fotsiny : hampidirina ny vidin'ny famantarana rehefa voankafy amin'ny mpikabary.",
    placeholderFor: "Santionan'ny famantarana tsy mbola voamarina ho an'ny {word}",
    unavailable: "Tsy misy media eo an-kavina ankehitriny.",
    replay: "Hiverina",
    slowMotion: "Amin'ny fomba aina",
    secondAngle: "Andininy faharoa",
    primaryAngle: "Andininy voalohany",
    demonstration: "Fampisehoana ny famantarana {word}",
  },
  exercises: {
    heading: "Fanadinana",
    position: "{current} amin'ny {total}",
    chooseHint: "Safidy valiny iray mba hahafahana mahazo valiny haingana.",
    correct: "Marina!",
    incorrect: "Tsy marina tanteraka",
    correctAnswer: "Valiny marina: {answer}",
    retry: "Haverina",
    continue: "Hankany",
    finish: "Hamafy ny lesona",
    explanationLabel: "Fanazavana",
    matchSignsLegend: "Fampisehoana famantarana",
    matchWordsLegend: "Teny ampifandraisina",
    matchStatus: "Paire voafaritra: {count} amin'ny {total}.",
  },
  summary: {
    title: "Lesona vita!",
    score: "Valiny marina: {correct} amin'ny {total}",
    xp: "+{xp} XP",
    level: "Ambaratonga {level}",
    streak:
      "{days, plural, =0 {Tsy mbola misy andro fikasam-bavana} one {Andro fikasam-bavana 1} other {Andro fikasam-bavana #}}",
    reviewTitle: "Famantarana haverina",
    reviewItem: "{word} — haverina ny {due}",
    reviewEmpty: "Tsy misy haverina ankehitriny. Hiverina rahampitso!",
    backToPath: "Hodidina amin'ny lalana",
    replay: "Hanomboka ny lesona indray",
  },
  common: {
    offline:
      "Tsy misy aterineto ianao: ny fampandrosoanao dia tehirizina amin'ity endrika ity.",
    draftLegend: "Takelaka, tsy voankafy",
  },
};

export default atlas;
