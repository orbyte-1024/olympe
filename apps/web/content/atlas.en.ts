import type { AtlasMessages } from "./atlas.fr";

const atlas: AtlasMessages = {
  meta: {
    title: "Atlas — Learn sign language",
    description:
      "An interactive path to learn sign language: lessons, exercises and XP progression.",
  },
  path: {
    title: "Learning path",
    description: "Pick a module and keep your progression going, one lesson at a time.",
    backHome: "Back to Olympe home",
    progressHeading: "Your progression",
    lessonProgress: "Lessons completed",
    level: "Level {level}",
    xp: "{xp} XP",
    streak:
      "{days, plural, =0 {No streak yet} one {1-day streak} other {#-day streak}}",
    modulesLabel: "Modules and lessons",
    lessonMeta:
      "{signs, plural, one {# sign} other {# signs}} · {exercises, plural, one {# exercise} other {# exercises}}",
    state: {
      locked: "Locked",
      available: "Available",
      inProgress: "In progress",
      completed: "Completed",
    },
    lockedHint: "Finish the previous lesson to unlock this one.",
    start: "Start",
    continue: "Continue",
    replay: "Review the lesson",
    draftNotice:
      "Demonstration content: the signs are not validated by a signer yet.",
    empty: "No lesson is available right now.",
  },
  lesson: {
    back: "Back to the path",
    wordLabel: "Word",
    study: "Study",
    reveal: "Show the sign",
    gestureTitle: "Gesture description",
    draftBadge: "Draft",
    signPosition: "Sign {current} of {total}",
    nextSign: "Next sign",
    startExercises: "Start the exercises",
    progressLabel: "Lesson progress",
    heading: "Lesson",
    draftGesturePending:
      "The gesture description stays hidden until a signer validates it.",
  },
  media: {
    placeholderBadge: "Placeholder",
    placeholderNote:
      "Demonstration media: the sign video will be added once a signer validates it.",
    placeholderFor: "Unvalidated sign placeholder for {word}",
    unavailable: "Media unavailable for now.",
    replay: "Replay",
    slowMotion: "Slow motion",
    secondAngle: "Second angle",
    primaryAngle: "Main angle",
    demonstration: "Demonstration of the sign {word}",
  },
  exercises: {
    heading: "Exercise",
    position: "{current} of {total}",
    chooseHint: "Pick an answer to get immediate feedback.",
    correct: "Correct!",
    incorrect: "Not quite",
    correctAnswer: "Correct answer: {answer}",
    retry: "Try again",
    continue: "Continue",
    finish: "Finish the lesson",
    explanationLabel: "Explanation",
    matchSignsLegend: "Sign demonstrations",
    matchWordsLegend: "Words to match",
    matchStatus: "Pairs matched: {count} of {total}.",
  },
  summary: {
    title: "Lesson complete!",
    score: "Correct answers: {correct} of {total}",
    xp: "+{xp} XP",
    level: "Level {level}",
    streak:
      "{days, plural, =0 {No streak yet} one {1-day streak} other {#-day streak}}",
    reviewTitle: "Signs to review",
    reviewItem: "{word} — review on {due}",
    reviewEmpty: "Nothing to review yet. Come back tomorrow!",
    backToPath: "Back to the path",
    replay: "Restart the lesson",
  },
  common: {
    offline: "You are offline: your progress stays saved on this device.",
    draftLegend: "Draft, not validated",
  },
};

export default atlas;
