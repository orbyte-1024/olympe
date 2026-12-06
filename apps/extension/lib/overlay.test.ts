// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { baseFontSize, createOverlay } from "./overlay";
import { DEFAULT_SUBTITLE_PREFS } from "./subtitle-style";

function videoAt(left: number, top: number, width: number, height: number) {
  const video = document.createElement("video");
  video.getBoundingClientRect = () => ({ left, top, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) });
  document.body.append(video);
  return video;
}

describe("subtitle overlay", () => {
  it("covers the video without taking clicks and hides when there is nothing to say", () => {
    document.body.innerHTML = "";
    const video = videoAt(20, 40, 640, 360);
    const overlay = createOverlay(document);

    overlay.render(video, "Bonjour.", DEFAULT_SUBTITLE_PREFS);
    const { style } = overlay.host;
    expect(overlay.host.parentNode).toBe(document.documentElement);
    expect([style.left, style.top, style.width, style.height]).toEqual(["20px", "40px", "640px", "360px"]);
    expect(style.getPropertyValue("pointer-events")).toBe("none");
    expect(style.getPropertyPriority("background")).toBe("important");
    expect(style.display).toBe("block");

    overlay.render(video, "", DEFAULT_SUBTITLE_PREFS);
    expect(style.display).toBe("none");
    overlay.destroy();
    expect(overlay.host.isConnected).toBe(false);
  });

  it("scales text with the video, with a readable minimum", () => {
    expect(baseFontSize(1080)).toBe(54);
    expect(baseFontSize(360)).toBe(18);
    expect(baseFontSize(120)).toBe(16);
  });
});
