import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserAtlasProgress } from "@olympe/contracts";
import { atlasCurriculum } from "@olympe/atlas";
import { createJSONStorage, type StateStorage } from "zustand/middleware";
import {
  ATLAS_PROGRESS_STORAGE_KEY,
  initialProgress,
  useAtlasProgress,
} from "@/lib/atlas-progress";
import { summarizeAtlasPath } from "@/lib/atlas-path";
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
    bfcacheId: "atlas-route-hydration-test",
  };
  return { ...actual, useRouter: () => router };
});

vi.mock("@/lib/preferences", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/preferences")>();
  return {
    ...actual,
    useReducedMotionPreference: () => false,
  };
});

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({ data: null, isPending: false }),
  },
}));

describe("Atlas /atlas route hydration", () => {
  beforeEach(() => {
    localStorage.clear();
    useAtlasProgress.getState().reset();
    localStorage.clear();
  });

  it("rehydrates the path route from local storage without errors", async () => {
    const firstLesson = atlasCurriculum.lessons[0]!;
    const storedProgress: UserAtlasProgress = {
      ...initialProgress(),
      xp: 45,
      level: 1,
      streak: { current: 1, longest: 1, lastCompletedDate: "2026-12-06" },
      completedLessonIds: [firstLesson.id],
      mastery: { [firstLesson.signIds[0]!]: 0.75 },
    };
    // Persist through the real store, then simulate a reload: the in-memory
    // state is cleared and the persisted snapshot is put back untouched.
    useAtlasProgress.setState({
      progress: storedProgress,
      session: null,
      lastCompletion: null,
    });
    const persisted = localStorage.getItem(ATLAS_PROGRESS_STORAGE_KEY);
    expect(persisted).not.toBeNull();
    useAtlasProgress.setState({
      progress: initialProgress(),
      session: null,
      lastCompletion: null,
    });
    localStorage.setItem(ATLAS_PROGRESS_STORAGE_KEY, persisted!);

    let resolveStoredSnapshot: ((value: string | null) => void) | undefined;
    const delayedStorage: StateStorage = {
      getItem: () =>
        new Promise((resolve) => {
          resolveStoredSnapshot = resolve;
        }),
      setItem: (key, value) => localStorage.setItem(key, value),
      removeItem: (key) => localStorage.removeItem(key),
    };
    useAtlasProgress.persist.setOptions({
      storage: createJSONStorage<unknown>(() => delayedStorage),
    });

    const expected = summarizeAtlasPath({
      curriculum: atlasCurriculum,
      progress: storedProgress,
      session: null,
    });

    renderWithI18n(
      <>
        <AtlasProgressHydrator />
        <AtlasLearningPage />
      </>,
    );

    expect(screen.getByText("Chargement de votre progression")).toBeTruthy();
    expect(screen.queryByText("0 XP")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();

    if (resolveStoredSnapshot === undefined) {
      throw new Error("The progress store did not start reading local storage.");
    }
    await act(async () => resolveStoredSnapshot?.(persisted));

    await waitFor(() => {
      expect(useAtlasProgress.getState().progress.xp).toBe(45);
    });

    const state = useAtlasProgress.getState();
    expect(state.hydrationError).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(state.progress).toEqual(storedProgress);
    expect(
      summarizeAtlasPath({
        curriculum: atlasCurriculum,
        progress: state.progress,
        session: state.session,
      }),
    ).toEqual(expected);

    expect(
      screen
        .getByRole("progressbar", { name: "Leçons terminées" })
        .getAttribute("aria-valuenow"),
    ).toBe("1");
    expect(expected.completedCount).toBe(1);
  });
});
