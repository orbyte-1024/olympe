// Atlas module messages. en and mg are typed against this file: a missing key fails typecheck.
const atlas = {
  meta: {
    title: "Atlas — Apprendre la langue des signes",
    description:
      "Un parcours interactif pour apprendre la langue des signes : leçons, exercices et progression en XP.",
  },
  path: {
    title: "Parcours",
    description: "Choisissez un module et continuez votre progression, leçon après leçon.",
    backHome: "Retour à l’accueil Olympe",
    progressHeading: "Votre progression",
    lessonProgress: "Leçons terminées",
    level: "Niveau {level}",
    xp: "{xp} XP",
    streak:
      "{days, plural, =0 {Aucune série pour le moment} one {Série de 1 jour} other {Série de # jours}}",
    modulesLabel: "Modules et leçons",
    lessonMeta:
      "{signs, plural, one {# signe} other {# signes}} · {exercises, plural, one {# exercice} other {# exercices}}",
    state: {
      locked: "Verrouillé",
      available: "Disponible",
      inProgress: "En cours",
      completed: "Terminé",
    },
    lockedHint: "Terminez la leçon précédente pour débloquer celle-ci.",
    start: "Commencer",
    continue: "Continuer",
    replay: "Revoir la leçon",
    draftNotice:
      "Contenu de démonstration : les signes ne sont pas encore validés par un signeur.",
    empty: "Aucune leçon n'est disponible pour le moment.",
  },
  lesson: {
    back: "Retour au parcours",
    wordLabel: "Mot",
    study: "Étudier",
    reveal: "Afficher le signe",
    gestureTitle: "Description du geste",
    draftBadge: "Brouillon",
    signPosition: "Signe {current} sur {total}",
    nextSign: "Signe suivant",
    startExercises: "Commencer les exercices",
    progressLabel: "Progression de la leçon",
    heading: "Leçon",
    draftGesturePending:
      "La description du geste reste masquée jusqu'à sa validation par un signeur.",
  },
  media: {
    placeholderBadge: "Placeholder",
    placeholderNote:
      "Média de démonstration : la vidéo du signe sera ajoutée après validation par un signeur.",
    placeholderFor: "Placeholder de signe non validé pour {word}",
    unavailable: "Média indisponible pour le moment.",
    replay: "Rejouer",
    slowMotion: "Ralenti",
    secondAngle: "Deuxième angle",
    primaryAngle: "Angle principal",
    demonstration: "Démonstration du signe {word}",
  },
  exercises: {
    heading: "Exercice",
    position: "{current} sur {total}",
    chooseHint: "Choisissez une réponse pour obtenir un retour immédiat.",
    correct: "Correct !",
    incorrect: "Pas tout à fait",
    correctAnswer: "Bonne réponse : {answer}",
    retry: "Réessayer",
    continue: "Continuer",
    finish: "Terminer la leçon",
    explanationLabel: "Explication",
    matchSignsLegend: "Démonstrations des signes",
    matchWordsLegend: "Mots à associer",
    matchStatus: "Paires associées : {count} sur {total}.",
  },
  summary: {
    title: "Leçon terminée !",
    score: "Bonnes réponses : {correct} sur {total}",
    xp: "+{xp} XP",
    level: "Niveau {level}",
    streak:
      "{days, plural, =0 {Aucune série pour le moment} one {Série de 1 jour} other {Série de # jours}}",
    reviewTitle: "Signes à réviser",
    reviewItem: "{word} — révision le {due}",
    reviewEmpty: "Rien à réviser pour le moment. Revenez demain !",
    backToPath: "Retour au parcours",
    replay: "Recommencer la leçon",
  },
  common: {
    offline:
      "Vous êtes hors ligne : votre progression reste enregistrée sur cet appareil.",
    draftLegend: "Brouillon, non validé",
  },
};

export type AtlasMessages = typeof atlas;
export default atlas;
