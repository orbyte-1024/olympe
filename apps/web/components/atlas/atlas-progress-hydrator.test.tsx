import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { createLessonSession } from "@olympe/atlas";
import {
  ATLAS_PROGRESS_STORAGE_KEY,
  initialProgress,
  useAtlasProgress,
} from "@/lib/atlas-progress";
import { AtlasProgressHydrator } from "./atlas-progress-hydrator";

describe("AtlasProgressHydrator", () => {
  beforeEach(() => {
    localStorage.clear();
    useAtlasProgress.getState().reset();
    localStorage.clear();
  });

  it("rehydrates learner progress from local storage after mount", async () => {
    const progress = { ...initialProgress(), xp: 42 };
    localStorage.setItem(
      ATLAS_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        state: {
          progress,
          session: createLessonSession("lesson-greetings-1"),
          lastCompletion: null,
        },
        version: 1,
      }),
    );

    render(<AtlasProgressHydrator />);

    await waitFor(() => {
      expect(useAtlasProgress.getState().progress.xp).toBe(42);
    });
    expect(useAtlasProgress.getState().session?.lessonId).toBe(
      "lesson-greetings-1",
    );
  });
});
