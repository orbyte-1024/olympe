import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { atlasCurriculum, createLessonSession } from "@olympe/atlas";
import { useAtlasProgress } from "@/lib/atlas-progress";
import { AtlasLearningPage } from "./atlas-learning-page";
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
    renderWithI18n(<AtlasLearningPage />);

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

    fireEvent.click(
      screen.getByRole("button", {
        name: "Démonstration du signe Bonjour",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Bonjour" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Démonstration du signe Au revoir",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Au revoir" }));
    expect(screen.getByText("Paires associées : 2 sur 2.")).toBeTruthy();
    expect(screen.getByText("Correct !")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Terminer la leçon" }));
    expect(screen.getByRole("heading", { name: "Leçon terminée !" })).toBeTruthy();
    expect(screen.getByText("Série de 1 jour")).toBeTruthy();
    expect(screen.getByText("Signes à réviser")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Recommencer la leçon" }));
    expect(screen.getByRole("heading", { name: "Bonjour" })).toBeTruthy();
  });
});
