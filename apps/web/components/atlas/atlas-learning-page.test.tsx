import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLessonSession } from "@olympe/atlas";
import { useAtlasProgress } from "@/lib/atlas-progress";
import { AtlasLearningPage } from "./atlas-learning-page";
import { renderWithI18n } from "./test-utils";

const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock("@/lib/preferences", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/preferences")>();
  return {
    ...actual,
    useReducedMotionPreference: () => motionPreference.reduced,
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
  beforeEach(() => {
    motionPreference.reduced = false;
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    localStorage.clear();
    useAtlasProgress.getState().reset();
    localStorage.clear();
  });

  it("shows module and lesson states with locked lessons disabled", () => {
    renderWithI18n(<AtlasLearningPage />);

    expect(screen.getByRole("heading", { name: "Parcours" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Salutations" })).toBeTruthy();
    expect(screen.getByText("Disponible")).toBeTruthy();
    expect(screen.getAllByText("Verrouillé").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Premiers mots: Commencer" }).hasAttribute("disabled")).toBe(
      false,
    );
    expect(
      screen.getByRole("button", { name: "La politesse: Commencer" }).hasAttribute("disabled"),
    ).toBe(true);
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
      screen.getByRole("button", { name: "Premiers mots: Commencer" }),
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
      screen.getByRole("button", { name: "Premiers mots: Commencer" }),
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

  it("reveals only marked draft placeholders and completes an accessible lesson", () => {
    renderWithI18n(<AtlasLearningPage />);

    fireEvent.click(
      screen.getByRole("button", { name: "Premiers mots: Commencer" }),
    );
    expect(screen.queryByText("Placeholder")).toBeNull();
    expect(screen.getByRole("heading", { name: "Bonjour" })).toBeTruthy();

    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Étudier" }));
      expect(screen.getByText("Placeholder")).toBeTruthy();
      expect(
        screen.getByText(
          "La description du geste reste masquée jusqu'à sa validation par un signeur.",
        ),
      ).toBeTruthy();
      expect(screen.queryByText("La main reste à hauteur d'épaule et décrit un arc lent.")).toBeNull();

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
        name: "Placeholder de signe non validé pour Bonjour",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Bonjour" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Placeholder de signe non validé pour Au revoir",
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
    expect(screen.queryByText("Placeholder")).toBeNull();
  });
});
