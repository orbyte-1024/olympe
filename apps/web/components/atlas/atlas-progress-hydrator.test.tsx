import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { atlasCurriculum, createLessonSession } from "@olympe/atlas";
import {
  ATLAS_PROGRESS_STORAGE_KEY,
  initialProgress,
  useAtlasProgress,
} from "@/lib/atlas-progress";
import { AtlasProgressHydrator } from "./atlas-progress-hydrator";
import { AtlasLearningPage } from "./atlas-learning-page";
import { renderWithI18n } from "./test-utils";

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  const router = {
    back: () => {},
    forward: () => {},
    refresh: () => {},
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    bfcacheId: "atlas-storage-test",
  };
  return { ...actual, useRouter: () => router };
});

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({ data: null, isPending: false }),
  },
}));

describe("AtlasProgressHydrator", () => {
  beforeEach(() => {
    localStorage.clear();
    useAtlasProgress.getState().reset();
    localStorage.clear();
  });

  it("rehydrates learner progress from local storage after mount", async () => {
    const progress = { ...initialProgress(), xp: 42 };
    const lesson = atlasCurriculum.lessons[0];
    const exerciseId = lesson?.exerciseIds[0];
    if (lesson === undefined || exerciseId === undefined) {
      throw new Error("The seed curriculum must include a lesson and exercise.");
    }
    const session = {
      ...createLessonSession(lesson.id),
      phase: "exercises" as const,
      studyIndex: 2,
      exerciseIndex: 0,
      answers: [{ exerciseId, choiceId: "saved-choice", correct: false }],
      revealedSignIds: ["sign-hello"],
    };
    localStorage.setItem(
      ATLAS_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        state: {
          progress,
          session,
          lastCompletion: null,
        },
        version: 1,
      }),
    );

    render(<AtlasProgressHydrator />);

    await waitFor(() => {
      expect(useAtlasProgress.getState().progress.xp).toBe(42);
    });
    expect(useAtlasProgress.getState().session).toEqual(session);
  });

  it("announces a storage failure and retries hydration", async () => {
    localStorage.setItem(ATLAS_PROGRESS_STORAGE_KEY, "{invalid json");

    renderWithI18n(
      <>
        <AtlasProgressHydrator />
        <AtlasLearningPage />
      </>,
    );

    await waitFor(() => {
      expect(useAtlasProgress.getState().hydrationError).toBe(true);
    });
    expect(screen.getByRole("alert").textContent).toContain(
      "La progression enregistrée n’a pas pu être chargée.",
    );

    localStorage.removeItem(ATLAS_PROGRESS_STORAGE_KEY);
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    await waitFor(() => {
      expect(useAtlasProgress.getState().hydrationError).toBe(false);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
