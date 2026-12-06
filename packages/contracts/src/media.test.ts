import { describe, expect, it } from "vitest";
import { youTubeVideoId } from "./media";

describe("youTubeVideoId", () => {
  it("extracts the video id of a YouTube embed URL", () => {
    expect(youTubeVideoId("https://www.youtube.com/embed/_59cgy-ZjKc")).toBe(
      "_59cgy-ZjKc",
    );
  });

  it("ignores other media sources", () => {
    expect(youTubeVideoId("/media/atlas/demo.mp4")).toBeNull();
    expect(youTubeVideoId("https://www.youtube.com/watch?v=_59cgy-ZjKc")).toBeNull();
    expect(youTubeVideoId("https://www.youtube.com/embed/too-short")).toBeNull();
  });
});
