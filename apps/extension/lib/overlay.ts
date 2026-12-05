// Subtitle overlay: drawn above the video in a closed shadow root, so the page's CSS cannot restyle it and it cannot
// restyle the page. It never takes clicks: the player's own controls keep working underneath.
import { frameStyle, lineStyle, type SubtitlePrefs } from "./subtitle-style";

/** Shared with the popup preview, so the preview is drawn by the same rules as the video overlay. */
export const OVERLAY_CSS = `
.frame { position: absolute; inset: 0; display: flex; flex-direction: column; box-sizing: border-box; padding: 3% 4% 9%; }
.line { max-width: 92%; box-sizing: border-box; padding: 0.15em 0.5em; border-radius: 0.2em; white-space: pre-wrap;
  font-family: system-ui, "Segoe UI", Roboto, Arial, sans-serif; font-weight: 500; line-height: 1.35; }
.line:empty { display: none; }
`;

/** Text size grows with the video: 5 % of its height, never under 16 px. */
export function baseFontSize(videoHeight: number): number {
  return Math.max(16, Math.round(videoHeight * 0.05));
}

export function createOverlay(doc: Document) {
  const host = doc.createElement("olympe-subtitles");
  // !important inline: the page's comfort styles (high contrast paints every element) must not reach this box.
  for (const [name, value] of Object.entries({ position: "fixed", "z-index": "2147483647", "pointer-events": "none", margin: "0", padding: "0",
    border: "0", background: "transparent", "box-shadow": "none", display: "none" })) host.style.setProperty(name, value, "important");
  const root = host.attachShadow({ mode: "closed" });
  const style = doc.createElement("style");
  style.textContent = OVERLAY_CSS;
  const frame = doc.createElement("div");
  frame.className = "frame";
  const line = doc.createElement("div");
  line.className = "line";
  frame.append(line);
  root.append(style, frame);
  let drawn = "";

  return {
    host,
    /** Places the overlay on the video's current box; cheap when nothing changed, so it can run every frame. */
    render(video: HTMLVideoElement, text: string, prefs: SubtitlePrefs) {
      // In fullscreen only the fullscreen element's subtree is painted: follow the video there.
      const full = doc.fullscreenElement;
      const parent = full && full !== video && full.contains(video) ? full : doc.documentElement;
      if (host.parentNode !== parent) parent.append(host);
      const box = video.getBoundingClientRect();
      const visible = Boolean(text) && box.width > 0 && box.height > 0;
      const key = visible ? `${box.left},${box.top},${box.width},${box.height},${text},${JSON.stringify(prefs)}` : "";
      if (key === drawn) return;
      drawn = key;
      host.style.setProperty("display", visible ? "block" : "none", "important");
      if (!visible) return;
      host.style.setProperty("left", `${box.left}px`, "important");
      host.style.setProperty("top", `${box.top}px`, "important");
      host.style.setProperty("width", `${box.width}px`, "important");
      host.style.setProperty("height", `${box.height}px`, "important");
      Object.assign(frame.style, frameStyle(prefs));
      Object.assign(line.style, lineStyle(prefs, baseFontSize(box.height)));
      line.textContent = text;
    },
    destroy() {
      host.remove();
    },
  };
}
