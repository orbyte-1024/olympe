import { createRef } from "react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AtlasMatchPairsExercise } from "@olympe/contracts";
import { atlasCurriculum, createLessonSession } from "@olympe/atlas";
import { useAtlasProgress } from "@/lib/atlas-progress";
import { AtlasLearningPage, MatchPairsExercise } from "./atlas-learning-page";
import { renderWithI18n } from "./test-utils";

const motionPreference = vi.hoisted(() => ({
  reduced: false,
  textSize: "m" as "s" | "m" | "l",
}));
const progressHydration = vi.hoisted(() => ({ hydrated: true }));

vi.mock("@/lib/preferences", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/preferences")>();
  return {
    ...actual,
    useReducedMotionPreference: () => motionPreference.reduced,
    usePreferences: () => ({
      ...actual.usePreferences(),
      textSize: motionPreference.textSize,
    }),
  };
});

vi.mock("@/lib/atlas-progress", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/atlas-progress")>();
  return {
    ...actual,
    useAtlasProgressHydrated: () => progressHydration.hydrated,
  };
});

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  const router = {
    back: () => {},
    forward: () => {},
    refresh: () => {},
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    bfcacheId: "atlas-test",
  };
  return { ...actual, useRouter: () => router };
});

function getMatchingExercise(): AtlasMatchPairsExercise {
  const exercise = atlasCurriculum.exercises.find(
    (item) => item.type === "match-pairs",
  );
  if (exercise?.type !== "match-pairs") {
    throw new Error("Expected the curriculum matching exercise.");
  }
  return exercise;
}

function renderMatchingExercise(
  exercise: AtlasMatchPairsExercise = getMatchingExercise(),
  onContinue = vi.fn(),
) {
  const session = {
    ...createLessonSession(exercise.lessonId),
    phase: "exercises" as const,
  };
  useAtlasProgress.setState({ session });

  const view = renderWithI18n(
    <MatchPairsExercise
      exercise={exercise}
      feedbackFocus={createRef<HTMLDivElement>()}
      isLast
      locale="fr"
      onContinue={onContinue}
      reducedMotion={motionPreference.reduced}
      session={session}
      stepHeading={createRef<HTMLHeadingElement>()}
      totalExercises={1}
    />,
  );
  return { ...view, onContinue, session };
}

function getMatchButton(
  container: HTMLElement,
  side: "sign" | "word",
  id: string,
): HTMLButtonElement {
  const button = container.querySelector<HTMLButtonElement>(
    `button[data-match-side="${side}"][data-match-id="${id}"]`,
  );
  if (button === null) throw new Error(`Missing ${side} matching button.`);
  return button;
}

function createFourPairExercise(): AtlasMatchPairsExercise {
  const base = getMatchingExercise();
  const signs = atlasCurriculum.signs.slice(0, 4);
  if (signs.length !== 4) throw new Error("Expected four curriculum signs.");
  return {
    ...base,
    id: "test-four-pair-match",
    pairs: signs.map((sign) => ({
      id: sign.id,
      media: sign.media,
      label: sign.translations,
    })),
  };
}

describe("AtlasLearningPage", () => {
  beforeEach(async () => {
    motionPreference.reduced = false;
    motionPreference.textSize = "m";
    progressHydration.hydrated = true;
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    localStorage.clear();
    useAtlasProgress.getState().reset();
    localStorage.clear();
    await useAtlasProgress.persist.rehydrate();
  });

  it("shows module and lesson states with locked lessons disabled", () => {
    renderWithI18n(<AtlasLearningPage />);

    expect(screen.getByRole("heading", { name: "Parcours" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Salutations" })).toBeTruthy();
    expect(screen.getAllByText("Disponible").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Verrouillé").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", {
        name: "Premiers mots: À faire maintenant — Commencer",
      }).hasAttribute("disabled"),
    ).toBe(false);
    expect(
      screen.getByRole("button", {
        name: "La politesse: Verrouillé",
      }).hasAttribute("disabled"),
    ).toBe(true);
    const lockedButton = screen.getByRole("button", {
      name: "La politesse: Verrouillé",
    });
    expect(lockedButton.getAttribute("aria-disabled")).toBe("true");
    expect(lockedButton.getAttribute("aria-describedby")).toBeTruthy();
    expect(lockedButton.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("shows a continue action for the saved in-progress lesson", () => {
    const first = atlasCurriculum.lessons[0]!;
    const second = atlasCurriculum.lessons.find(
      (lesson) => lesson.trackId === first.trackId && lesson.order === first.order + 1,
    );
    if (second === undefined) throw new Error("Expected a second lesson.");
    useAtlasProgress.setState((state) => ({
      progress: {
        ...state.progress,
        completedLessonIds: [first.id],
      },
    }));
    useAtlasProgress.getState().startLesson(second.id);

    renderWithI18n(<AtlasLearningPage />);

    expect(
      screen.getByRole("button", {
        name: `${second.title.fr}: En cours — Continuer`,
      }),
    ).toBeTruthy();
    expect(screen.getByText("Continuer")).toBeTruthy();
  });

  it("shows the completed state, icon, and updated counters", () => {
    const first = atlasCurriculum.lessons[0]!;
    useAtlasProgress.setState((state) => ({
      progress: {
        ...state.progress,
        completedLessonIds: [first.id],
      },
    }));

    renderWithI18n(<AtlasLearningPage />);

    const completedButton = screen.getByRole("button", {
      name: "Premiers mots: Terminé — Revoir la leçon",
    });
    expect(completedButton.getAttribute("data-atlas-step-button")).toBe(
      "completed",
    );
    expect(completedButton.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(
      screen.getByRole("progressbar", { name: "Leçons terminées" }).getAttribute(
        "aria-valuenow",
      ),
    ).toBe("1");
    expect(screen.getByText(/1\/2 leçons/)).toBeTruthy();
  });

  it("stacks lesson steps when enlarged text is enabled", () => {
    motionPreference.textSize = "l";

    renderWithI18n(<AtlasLearningPage />);

    expect(
      document.querySelector('[data-expanded-text="true"]'),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Premiers mots: À faire maintenant — Commencer",
      }),
    ).toBeTruthy();
  });

  it("provides an accessible home link and learning-path progress", () => {
    renderWithI18n(<AtlasLearningPage />);

    expect(
      screen.getByRole("link", { name: "Retour à l’accueil Olympe" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("progressbar", { name: "Leçons terminées" }).getAttribute(
        "aria-valuenow",
      ),
    ).toBe("0");
  });

  it("keeps the path neutral until saved progress is hydrated", () => {
    progressHydration.hydrated = false;

    renderWithI18n(<AtlasLearningPage />);

    expect(screen.getByText("Chargement de votre progression")).toBeTruthy();
    expect(document.querySelector('[aria-busy="true"]')).toBeTruthy();
    expect(screen.queryByText("0 XP")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("hides answer captions and answer-bearing media names in video recognition", () => {
    const lesson = atlasCurriculum.lessons.find(
      (item) => item.id === "lesson-greetings-1",
    );
    if (lesson === undefined) throw new Error("Expected the greetings lesson.");
    const exercise = atlasCurriculum.exercises.find(
      (item) => item.id === "ex-hello-recognition",
    );
    if (exercise?.type !== "video-recognition") {
      throw new Error("Expected the hello recognition exercise.");
    }

    useAtlasProgress.setState({
      session: {
        ...createLessonSession(lesson.id),
        phase: "exercises",
      },
    });

    const { container } = renderWithI18n(<AtlasLearningPage />);
    const media = container.querySelector("iframe, video, img");

    expect(container.querySelector("figcaption")).toBeNull();
    expect(media).not.toBeNull();
    const accessibleText = [
      media?.getAttribute("title"),
      media?.getAttribute("aria-label"),
      media?.getAttribute("alt"),
    ]
      .filter((value): value is string => value !== null)
      .join(" ");
    expect(accessibleText).not.toBe("");
    expect(accessibleText.toLocaleLowerCase()).not.toContain(
      "bonjour".toLocaleLowerCase(),
    );
  });

  it("uses a safe media name for glossary videos whose alt text is the answer", () => {
    const exercise = atlasCurriculum.exercises.find((item) => {
      if (item.type !== "video-recognition") return false;
      const correctChoice = item.choices.find(
        (choice) => choice.id === item.correctChoiceId,
      );
      const sign = atlasCurriculum.signs.find(
        (candidate) => candidate.id === item.signId,
      );
      return (
        correctChoice !== undefined &&
        sign !== undefined &&
        !sign.media.placeholder &&
        item.textAlternative.fr === correctChoice.label.fr
      );
    });
    if (exercise?.type !== "video-recognition") {
      throw new Error("Expected a glossary video whose alt text is its answer.");
    }
    const correctChoice = exercise.choices.find(
      (choice) => choice.id === exercise.correctChoiceId,
    );
    const lesson = atlasCurriculum.lessons.find(
      (item) => item.id === exercise.lessonId,
    );
    if (correctChoice === undefined || lesson === undefined) {
      throw new Error("Expected the glossary exercise and lesson data.");
    }
    const exerciseIndex = lesson.exerciseIds.indexOf(exercise.id);
    if (exerciseIndex < 0) throw new Error("Expected the exercise in its lesson.");

    useAtlasProgress.setState({
      session: {
        ...createLessonSession(lesson.id),
        phase: "exercises",
        exerciseIndex,
      },
    });

    const { container } = renderWithI18n(<AtlasLearningPage />);
    const media = container.querySelector("iframe, video, img");
    const accessibleText = [
      media?.getAttribute("title"),
      media?.getAttribute("aria-label"),
      media?.getAttribute("alt"),
    ]
      .filter((value): value is string => value !== null)
      .join(" ");

    expect(container.querySelector("figcaption")).toBeNull();
    expect(accessibleText).toBe("Démonstration du signe pour cette question");
    expect(accessibleText.toLocaleLowerCase()).not.toContain(
      correctChoice.label.fr.toLocaleLowerCase(),
    );
  });

  it("keeps the sign caption visible while learning the sign", () => {
    const lesson = atlasCurriculum.lessons.find(
      (item) => item.id === "lesson-greetings-1",
    );
    if (lesson === undefined) throw new Error("Expected the greetings lesson.");
    const sign = atlasCurriculum.signs.find((item) => item.id === "sign-hello");
    if (sign === undefined) throw new Error("Expected the hello sign.");

    useAtlasProgress.setState({
      session: {
        ...createLessonSession(lesson.id),
        revealedSignIds: [sign.id],
      },
    });

    const { container } = renderWithI18n(<AtlasLearningPage />);

    expect(container.querySelector("figcaption")?.textContent).toBe(
      sign.media.captions.fr,
    );
  });

  it("hides answer captions in sign-to-word exercises", () => {
    const exercise = atlasCurriculum.exercises.find(
      (item) => item.type === "sign-to-word",
    );
    if (exercise?.type !== "sign-to-word") {
      throw new Error("Expected a sign-to-word exercise.");
    }
    const lesson = atlasCurriculum.lessons.find(
      (item) => item.id === exercise.lessonId,
    );
    const targetSign = atlasCurriculum.signs.find(
      (item) => item.id === exercise.signId,
    );
    if (lesson === undefined || targetSign === undefined) {
      throw new Error("Expected the sign-to-word lesson and sign.");
    }
    const exerciseIndex = lesson.exerciseIds.indexOf(exercise.id);
    if (exerciseIndex < 0) throw new Error("Expected the exercise in its lesson.");

    useAtlasProgress.setState({
      session: {
        ...createLessonSession(lesson.id),
        phase: "exercises",
        exerciseIndex,
      },
    });

    const { container } = renderWithI18n(<AtlasLearningPage />);

    // Caption should be hidden in sign-to-word exercises (same as video-recognition)
    expect(container.querySelector("figcaption")).toBeNull();
  });

  it("hides answer captions in all video-choice exercises across the curriculum", () => {
    // Every exercise that shows a target video and asks for the word must hide
    // the caption, regardless of the specific sign or lesson.
    const videoChoiceTypes = ["video-recognition", "sign-to-word"];
    const exercises = atlasCurriculum.exercises.filter((item) =>
      videoChoiceTypes.includes(item.type),
    );
    expect(exercises.length).toBeGreaterThan(0);

    for (const exercise of exercises) {
      const lesson = atlasCurriculum.lessons.find(
        (item) => item.id === exercise.lessonId,
      );
      if (lesson === undefined) continue;
      const exerciseIndex = lesson.exerciseIds.indexOf(exercise.id);
      if (exerciseIndex < 0) continue;

      useAtlasProgress.setState({
        session: {
          ...createLessonSession(lesson.id),
          phase: "exercises",
          exerciseIndex,
        },
      });

      const { container, unmount } = renderWithI18n(<AtlasLearningPage />);

      const media = container.querySelector("iframe, video, img");
      const accessibleText = [
        media?.getAttribute("title"),
        media?.getAttribute("aria-label"),
        media?.getAttribute("alt"),
      ]
        .filter((value): value is string => value !== null)
        .join(" ");

      // Caption must not be rendered at all
      expect(container.querySelector("figcaption")).toBeNull();
      // Accessible name must not contain the answer word (for video-recognition and sign-to-word)
      if (
        exercise.type === "video-recognition" ||
        exercise.type === "sign-to-word"
      ) {
        const targetSign = atlasCurriculum.signs.find(
          (s) => s.id === exercise.signId,
        );
        if (targetSign !== undefined) {
          expect(accessibleText.toLocaleLowerCase()).not.toContain(
            targetSign.translations.fr.toLocaleLowerCase(),
          );
        }
      }

      unmount();
    }
  });

  it("shows a retry action when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });
    renderWithI18n(<AtlasLearningPage />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Vous êtes hors ligne : votre progression reste enregistrée sur cet appareil.",
        ),
      ).toBeTruthy();
    });
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeTruthy();
  });

  it("moves keyboard focus to the current question, feedback, and next question", () => {
    renderWithI18n(<AtlasLearningPage />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Premiers mots: À faire maintenant — Commencer",
      }),
    );
    expect(document.querySelector('[data-atlas-motion="slide"]')).toBeTruthy();
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Étudier" }));
      fireEvent.click(
        screen.getByRole("button", {
          name: index === 2 ? "Commencer les exercices" : "Signe suivant",
        }),
      );
    }

    const firstQuestion = screen.getByRole("heading", { level: 3 });
    expect(document.activeElement).toBe(firstQuestion);
    expect(firstQuestion.getAttribute("aria-live")).toBe("polite");

    fireEvent.click(screen.getByRole("button", { name: "Eau" }));
    const feedback = screen.getByRole("status");
    expect(document.querySelector('[data-atlas-motion="feedback"]')).toBeTruthy();
    expect(document.activeElement).toBe(feedback);
    expect(feedback.getAttribute("aria-live")).toBe("polite");

    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    fireEvent.click(screen.getByRole("button", { name: "Bonjour" }));
    expect(document.activeElement).toBe(screen.getByRole("status"));

    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    const nextQuestion = screen.getByRole("heading", { level: 3 });
    expect(nextQuestion).not.toBe(firstQuestion);
    expect(document.activeElement).toBe(nextQuestion);
  });

  it("uses immediate state changes and skips the completion celebration for reduced motion", () => {
    motionPreference.reduced = true;
    useAtlasProgress.getState().startLesson("lesson-greetings-1");
    useAtlasProgress.setState({
      session: {
        ...createLessonSession("lesson-greetings-1"),
        phase: "summary",
      },
    });

    renderWithI18n(<AtlasLearningPage />);

    expect(document.querySelector('[data-atlas-motion="slide"]')).toBeNull();
    expect(document.querySelector('[data-atlas-motion="reduced"]')).toBeTruthy();
    expect(document.querySelector("[data-atlas-celebration]")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Leçon terminée !" }).getAttribute("aria-live"),
    ).toBe("polite");
  });

  it("omits question and feedback transitions when reduced motion is enabled", () => {
    motionPreference.reduced = true;
    renderWithI18n(<AtlasLearningPage />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Premiers mots: À faire maintenant — Commencer",
      }),
    );
    expect(document.querySelector('[data-atlas-motion="slide"]')).toBeNull();
    expect(document.querySelector('[data-atlas-motion="reduced"]')).toBeTruthy();

    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Étudier" }));
      fireEvent.click(
        screen.getByRole("button", {
          name: index === 2 ? "Commencer les exercices" : "Signe suivant",
        }),
      );
    }

    fireEvent.click(screen.getByRole("button", { name: "Eau" }));
    expect(screen.getByRole("status")).toBeTruthy();
    expect(document.querySelector('[data-atlas-motion="feedback"]')).toBeNull();
  });

  it("reveals the real sign videos and completes an accessible lesson", () => {
    const { container } = renderWithI18n(<AtlasLearningPage />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Premiers mots: À faire maintenant — Commencer",
      }),
    );
    expect(screen.getByRole("heading", { name: "Bonjour" })).toBeTruthy();

    const words = ["Bonjour", "Merci", "Au revoir"];
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Étudier" }));
      expect(
        screen
          .getByTitle(`Démonstration du signe ${words[index]}`)
          .getAttribute("src"),
      ).toMatch(/^https:\/\/www\.youtube\.com\/embed\//);
      expect(
        screen.queryByText("Aucune démonstration vidéo pour ce signe pour le moment."),
      ).toBeNull();

      fireEvent.click(
        screen.getByRole("button", {
          name: index === 2 ? "Commencer les exercices" : "Signe suivant",
        }),
      );
    }

    fireEvent.click(screen.getByRole("button", { name: "Eau" }));
    expect(screen.getByText("Pas tout à fait")).toBeTruthy();
    expect(screen.getByText("Bonne réponse : Bonjour")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    fireEvent.click(screen.getByRole("button", { name: "Bonjour" }));
    expect(screen.getByText("Correct !")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    fireEvent.click(screen.getByRole("button", { name: "Merci" }));
    expect(screen.getByText("Correct !")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    const exercise = atlasCurriculum.exercises.find(
      (item) => item.type === "match-pairs",
    );
    if (exercise?.type !== "match-pairs") {
      throw new Error("Expected the greetings matching exercise.");
    }
    const hello = exercise.pairs.find((pair) => pair.label.fr === "Bonjour");
    const goodbye = exercise.pairs.find((pair) => pair.label.fr === "Au revoir");
    if (hello === undefined || goodbye === undefined) {
      throw new Error("Expected greetings matching pairs.");
    }
    const matchButton = (side: "sign" | "word", id: string) => {
      const button = container.querySelector<HTMLButtonElement>(
        `[data-match-side="${side}"][data-match-id="${id}"]`,
      );
      if (button === null) throw new Error(`Missing ${side} matching button.`);
      return button;
    };

    fireEvent.click(matchButton("sign", hello.id));
    fireEvent.click(matchButton("word", hello.id));
    fireEvent.click(matchButton("word", goodbye.id));
    fireEvent.click(matchButton("sign", goodbye.id));
    expect(screen.getByText("Paires associées : 2 sur 2.")).toBeTruthy();
    expect(screen.getByText("Correct !")).toBeTruthy();
    expect(
      useAtlasProgress.getState().session?.answers.filter(
        (answer) => answer.exerciseId === exercise.id,
      ),
    ).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Terminer la leçon" }));
    expect(screen.getByRole("heading", { name: "Leçon terminée !" })).toBeTruthy();
    expect(screen.getByText("Série de 1 jour")).toBeTruthy();
    expect(screen.getByText("Signes à réviser")).toBeTruthy();
    const completion = useAtlasProgress.getState().lastCompletion;
    if (completion === null) throw new Error("Expected lesson completion.");
    expect(
      screen.getByText(`Bonnes réponses : ${completion.correct} sur ${completion.total}`),
    ).toBeTruthy();
    expect(screen.getByText(`+${completion.xpGained} XP`)).toBeTruthy();
    expect(useAtlasProgress.getState().progress.xp).toBe(completion.xpGained);
    expect(
      useAtlasProgress.getState().progress.completedLessonIds.filter(
        (lessonId) => lessonId === "lesson-greetings-1",
      ),
    ).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Recommencer la leçon" }));
    expect(screen.getByRole("heading", { name: "Bonjour" })).toBeTruthy();
  });

  it("supports selection in either order, deselection, pair locking and single scoring", () => {
    const exercise = getMatchingExercise();
    const [first, second] = exercise.pairs;
    if (first === undefined || second === undefined) {
      throw new Error("Expected two matching pairs.");
    }
    const onContinue = vi.fn();
    const { container } = renderMatchingExercise(exercise, onContinue);
    const firstSign = getMatchButton(container, "sign", first.id);
    const firstWord = getMatchButton(container, "word", first.id);
    const secondSign = getMatchButton(container, "sign", second.id);
    const secondWord = getMatchButton(container, "word", second.id);

    expect(firstSign.tabIndex).toBe(0);
    fireEvent.click(firstSign);
    expect(firstSign.getAttribute("aria-pressed")).toBe("true");
    fireEvent.keyDown(firstSign, { key: "Escape" });
    expect(firstSign.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(firstSign);
    fireEvent.click(firstSign);
    expect(firstSign.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(firstSign);
    fireEvent.click(firstWord);
    expect(screen.getByText("Paires associées : 1 sur 2.")).toBeTruthy();
    expect(firstSign.disabled).toBe(true);
    expect(firstWord.disabled).toBe(true);
    expect(firstSign.getAttribute("aria-label")).toContain("Associé");

    fireEvent.click(secondWord);
    expect(secondWord.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(secondSign);
    expect(screen.getByText("Paires associées : 2 sur 2.")).toBeTruthy();
    expect(screen.getByText("Correct !")).toBeTruthy();
    expect(useAtlasProgress.getState().session?.answers).toHaveLength(1);
    expect(useAtlasProgress.getState().session?.answers[0]?.correct).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Terminer la leçon" }));
    expect(onContinue).toHaveBeenCalledOnce();
    expect(useAtlasProgress.getState().session?.answers).toHaveLength(1);
  });

  it("announces incorrect pairs, clears selection and honors reduced motion", () => {
    motionPreference.reduced = true;
    const exercise = getMatchingExercise();
    const [first, second] = exercise.pairs;
    if (first === undefined || second === undefined) {
      throw new Error("Expected two matching pairs.");
    }
    const { container } = renderMatchingExercise(exercise);
    const firstSign = getMatchButton(container, "sign", first.id);
    const firstWord = getMatchButton(container, "word", first.id);
    const secondWord = getMatchButton(container, "word", second.id);
    const secondSign = getMatchButton(container, "sign", second.id);

    fireEvent.click(firstSign);
    fireEvent.click(secondWord);

    expect(screen.getByRole("status").textContent).toContain(
      "Cette démonstration et ce mot ne correspondent pas.",
    );
    expect(firstSign.getAttribute("aria-pressed")).toBe("false");
    expect(secondWord.getAttribute("aria-pressed")).toBe("false");
    expect(firstSign.getAttribute("data-match-state")).toBe("incorrect");
    expect(secondWord.getAttribute("data-match-state")).toBe("incorrect");
    expect(firstSign.getAttribute("data-shake")).toBe("false");
    expect(firstSign.disabled).toBe(false);
    expect(secondWord.disabled).toBe(false);

    fireEvent.click(firstSign);
    fireEvent.click(firstWord);
    fireEvent.click(secondSign);
    fireEvent.click(secondWord);
    expect(screen.getByText("Pas tout à fait")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(screen.getByText("Paires associées : 0 sur 2.")).toBeTruthy();
    fireEvent.click(firstWord);
    fireEvent.click(firstSign);
    fireEvent.click(secondSign);
    fireEvent.click(secondWord);
    expect(screen.getByText("Correct !")).toBeTruthy();
    expect(useAtlasProgress.getState().session?.answers).toHaveLength(1);
    expect(useAtlasProgress.getState().session?.answers[0]?.correct).toBe(false);
  });

  it("keeps a stable distinct word order and matches four curriculum pairs", () => {
    const exercise = createFourPairExercise();
    const { container } = renderMatchingExercise(exercise);
    const order = (side: "sign" | "word") =>
      Array.from(
        container.querySelectorAll<HTMLButtonElement>(
          `button[data-match-side="${side}"]`,
        ),
      ).map((button) => button.dataset.matchId);
    const signOrder = order("sign");
    const wordOrder = order("word");

    expect(signOrder).toHaveLength(4);
    expect(wordOrder).toHaveLength(4);
    expect(new Set(signOrder).size).toBe(4);
    expect(signOrder).not.toEqual(wordOrder);

    const firstId = signOrder[0];
    if (firstId === undefined) throw new Error("Expected a first sign.");
    fireEvent.click(getMatchButton(container, "sign", firstId));
    expect(order("sign")).toEqual(signOrder);
    expect(order("word")).toEqual(wordOrder);
    fireEvent.click(getMatchButton(container, "word", firstId));

    for (const id of signOrder.slice(1)) {
      if (id === undefined) throw new Error("Expected a matching sign id.");
      fireEvent.click(getMatchButton(container, "word", id));
      fireEvent.click(getMatchButton(container, "sign", id));
    }

    expect(screen.getByText("Paires associées : 4 sur 4.")).toBeTruthy();
    expect(screen.getByText("Correct !")).toBeTruthy();
  });

  it("keeps sign selection separate from playback and hides answer words from media names", () => {
    const exercise = getMatchingExercise();
    const hello = exercise.pairs.find((pair) => pair.label.fr === "Bonjour");
    if (hello === undefined) throw new Error("Expected the hello sign pair.");
    const { container } = renderMatchingExercise(exercise);
    const sign = getMatchButton(container, "sign", hello.id);
    const signButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>(
        'button[data-match-side="sign"]',
      ),
    );
    const signIndex = signButtons.findIndex(
      (button) => button.dataset.matchId === hello.id,
    );
    if (signIndex < 0) throw new Error("Expected the hello sign button.");
    const playback = screen.getByRole("button", {
      name: `Lire la vidéo de la démonstration ${signIndex + 1}`,
    });

    expect(sign.getAttribute("aria-label")).not.toContain("Bonjour");
    fireEvent.click(sign);
    expect(sign.getAttribute("aria-pressed")).toBe("true");
    expect(playback.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(playback);
    expect(playback.getAttribute("aria-expanded")).toBe("true");
    const playerId = playback.getAttribute("aria-controls");
    const player = container.querySelector(
      `#${playerId} iframe, #${playerId} video, #${playerId} img`,
    );
    expect(player).not.toBeNull();
    const accessibleText = [
      player?.getAttribute("title"),
      player?.getAttribute("aria-label"),
      player?.getAttribute("alt"),
    ]
      .filter((value): value is string => value !== null)
      .join(" ");
    expect(accessibleText.toLocaleLowerCase()).not.toContain("bonjour");
  });

  it("supports desktop drag-and-drop between sign demonstrations and words", async () => {
    const previousMatchMedia = Object.getOwnPropertyDescriptor(
      window,
      "matchMedia",
    );
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (query: string) =>
        ({
          matches: query === "(pointer: fine)",
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) satisfies MediaQueryList,
    });

    try {
      const exercise = getMatchingExercise();
      const first = exercise.pairs[0];
      if (first === undefined) throw new Error("Expected a matching pair.");
      const { container } = renderMatchingExercise(exercise);
      const sign = getMatchButton(container, "sign", first.id);
      const word = getMatchButton(container, "word", first.id);
      await waitFor(() => expect(sign.getAttribute("draggable")).toBe("true"));

      const data = new Map<string, string>();
      const dataTransfer = {
        effectAllowed: "",
        getData: (format: string) => data.get(format) ?? "",
        setData: (format: string, value: string) => data.set(format, value),
      };
      const dispatchDrag = (target: HTMLElement, type: string) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
        fireEvent(target, event);
      };

      dispatchDrag(sign, "dragstart");
      dispatchDrag(word, "dragover");
      dispatchDrag(word, "drop");

      expect(screen.getByText("Paires associées : 1 sur 2.")).toBeTruthy();
      expect(sign.disabled).toBe(true);
      expect(word.disabled).toBe(true);
    } finally {
      if (previousMatchMedia === undefined) {
        Reflect.deleteProperty(window, "matchMedia");
      } else {
        Object.defineProperty(window, "matchMedia", previousMatchMedia);
      }
    }
  });

  it("does not enable dragging for a coarse pointer", async () => {
    const previousMatchMedia = Object.getOwnPropertyDescriptor(
      window,
      "matchMedia",
    );
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (query: string) =>
        ({
          matches: false,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) satisfies MediaQueryList,
    });

    try {
      const exercise = getMatchingExercise();
      const first = exercise.pairs[0];
      if (first === undefined) throw new Error("Expected a matching pair.");
      const { container } = renderMatchingExercise(exercise);
      const sign = getMatchButton(container, "sign", first.id);

      await waitFor(() => expect(sign.getAttribute("draggable")).toBe("false"));
    } finally {
      if (previousMatchMedia === undefined) {
        Reflect.deleteProperty(window, "matchMedia");
      } else {
        Object.defineProperty(window, "matchMedia", previousMatchMedia);
      }
    }
  });

  it("prevents status text overflow in matching chips with long labels", () => {
    const exercise = getMatchingExercise();
    const longWord = "A".repeat(35);
    const longStatus = "Voafaritra tsara ny paire manan-danja indrindra";
    const longExercise = {
      ...exercise,
      id: "test-overflow-match",
      pairs: exercise.pairs.map((pair) => ({
        ...pair,
        label: { fr: longWord, en: longWord, mg: longWord },
      })),
    };
    const { container } = renderMatchingExercise(longExercise);

    const wordChips = container.querySelectorAll<HTMLButtonElement>(
      'button[data-match-side="word"]',
    );
    expect(wordChips.length).toBeGreaterThan(0);
    for (const chip of wordChips) {
      // The word and status should be wrapped in containers that allow wrapping
      const wordSpan = chip.querySelector("span");
      expect(wordSpan).not.toBeNull();
      expect(chip.className).toContain("flex-wrap");
    }

    // Verify the sign status paragraph also allows wrapping
    const signStatuses = container.querySelectorAll<HTMLParagraphElement>(
      'p[data-match-state]',
    );
    expect(signStatuses.length).toBeGreaterThan(0);
    for (const p of signStatuses) {
      expect(p.className).toContain("flex-wrap");
    }
  });
});
