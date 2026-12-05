import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { applyComfort, parseComfort, STORAGE_KEY } from "../lib/comfort";
import { MESSAGES, type Locale } from "../lib/i18n";
import { createOverlay } from "../lib/overlay";
import { createReader, readableBlocks, type ReaderLang } from "../lib/reader";
import { parseSubtitlePrefs, SUBTITLE_KEY } from "../lib/subtitle-style";
import { createSubtitleSession, toBase64, type SubtitleSession, type SubtitleState } from "../lib/subtitles";
import type { TranscribeMessage, TranscribeResult } from "../lib/transcribe";
import { describeVideos, findVideos, type VideoInfo } from "../lib/videos";

export type ContentMessage =
  | { type: "olympe:read"; lang: ReaderLang }
  | { type: "olympe:pause" | "olympe:resume" | "olympe:stop" | "olympe:state" | "olympe:selection" }
  | { type: "olympe:subtitles" | "olympe:subtitles-stop" }
  | { type: "olympe:subtitles-start"; index: number; locale: Locale };

/** Answer to every subtitle message: the videos found now and what the subtitles are doing. */
export type SubtitleReport = { videos: VideoInfo[]; state: SubtitleState; index?: number };

declare global {
  interface Window {
    __olympeLoaded?: boolean;
  }
}

// A fatal error stays on the video long enough to be read, then the overlay goes away.
const ERROR_MS = 8000;

export default defineContentScript({
  // Not in the manifest: the popup injects it into the active tab (activeTab), or it is registered
  // on every site only after the user grants that optional permission.
  registration: "runtime",
  runAt: "document_start",
  async main() {
    // The popup injects this file each time it opens: wire the page only once.
    if (window.__olympeLoaded) return;
    window.__olympeLoaded = true;

    const stored = await browser.storage.local.get([STORAGE_KEY, SUBTITLE_KEY]);
    applyComfort(document, parseComfort(stored[STORAGE_KEY]));
    const subtitles = createSubtitleController();
    subtitles.style(stored[SUBTITLE_KEY]);
    // Settings live in storage only, so every open tab follows a change made in the popup.
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (STORAGE_KEY in changes) applyComfort(document, parseComfort(changes[STORAGE_KEY].newValue));
      if (SUBTITLE_KEY in changes) subtitles.style(changes[SUBTITLE_KEY].newValue);
    });

    const reader = createReader(window.speechSynthesis);
    // Speech and subtitles run in the page, not the popup, so they keep going once the popup closes.
    browser.runtime.onMessage.addListener((message: ContentMessage, _sender, sendResponse) => {
      if (message.type === "olympe:subtitles") return sendResponse(subtitles.report());
      if (message.type === "olympe:subtitles-start") return sendResponse(subtitles.start(message.index, message.locale));
      if (message.type === "olympe:subtitles-stop") return sendResponse(subtitles.stop());
      const selection = window.getSelection()?.toString().trim() ?? "";
      if (message.type === "olympe:read") reader.play(selection ? [{ text: selection }] : readableBlocks(document), message.lang);
      else if (message.type === "olympe:pause") reader.pause();
      else if (message.type === "olympe:resume") reader.resume();
      else if (message.type === "olympe:stop") reader.stop();
      // The selection leaves the page only on this explicit request from the popup.
      sendResponse(message.type === "olympe:selection" ? selection : reader.state);
    });
  },
});

function createSubtitleController() {
  let active: { video: HTMLVideoElement; session: SubtitleSession; overlay: ReturnType<typeof createOverlay>; frame: number } | undefined;
  let last: SubtitleState = { status: "off" };
  let prefs = parseSubtitlePrefs(undefined);

  function report(): SubtitleReport {
    const videos = findVideos(document);
    const index = active ? videos.indexOf(active.video) : -1;
    return { videos: describeVideos(videos), state: active?.session.state ?? last, index: index >= 0 ? index : undefined };
  }

  function stop(): SubtitleReport {
    if (active) {
      cancelAnimationFrame(active.frame);
      active.session.stop();
      active.overlay.destroy();
      active = undefined;
    }
    last = { status: "off" };
    return report();
  }

  function start(index: number, locale: Locale): SubtitleReport {
    stop();
    const video = findVideos(document)[index];
    if (!video) {
      last = { status: "error", error: "video_gone" };
      return report();
    }
    const t = MESSAGES[locale];
    const overlay = createOverlay(document);
    const transcribe = async (audio: Blob): Promise<TranscribeResult> => {
      const message: TranscribeMessage = { type: "olympe:transcribe", audio: await toBase64(audio), mime: audio.type };
      try {
        return ((await browser.runtime.sendMessage(message)) as TranscribeResult | undefined) ?? { error: "unavailable" };
      } catch {
        return { error: "unavailable" }; // the extension was reloaded or its worker is unreachable
      }
    };
    const session = createSubtitleSession({ video, transcribe });
    const current = { video, session, overlay, frame: 0 };
    active = current;

    // One frame loop follows the video's box, time and state: scroll, resize, fullscreen and seeks need no extra wiring.
    const draw = () => {
      if (active !== current) return;
      if (!video.isConnected && session.state.status !== "error") session.fail("video_gone");
      const { status, error } = session.state;
      const text = session.textAt(video.currentTime);
      const notice = status === "loading" ? t.subtitleStatus.loading : error ? t.subtitleErrors[error] : "";
      overlay.render(video, text || notice, prefs);
      if (status === "error") {
        last = session.state;
        setTimeout(() => {
          if (active === current) {
            overlay.destroy();
            active = undefined;
          }
        }, ERROR_MS);
        return;
      }
      current.frame = requestAnimationFrame(draw);
    };
    draw();
    return report();
  }

  /** Saved appearance; the frame loop picks it up on the next frame, so changes show live on the video. */
  function style(raw: unknown) {
    prefs = parseSubtitlePrefs(raw);
  }

  return { report, start, stop, style };
}
