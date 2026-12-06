import { createApiClient } from "@olympe/contracts";
import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { API_KEY, apiOrigin, DEFAULT_API, parseTranscribeMessage, parseVideoLanguage, transcribeChunk, VIDEO_LANGUAGE_KEY, type TranscribeResult } from "../lib/transcribe";

// Content scripts are bound by the page's CORS rules, so subtitle audio reaches the Olympe API through here.
export default defineBackground(() => {
  const controllers = new Map<string, AbortController>();
  browser.runtime.onMessage.addListener((raw: unknown, sender, sendResponse) => {
    const cancel = raw as { type?: string; requestId?: unknown } | null;
    if (cancel?.type === "olympe:transcribe-cancel" && typeof cancel.requestId === "string" && sender.id === browser.runtime.id) {
      controllers.get(cancel.requestId)?.abort();
      return;
    }
    const message = parseTranscribeMessage(raw);
    if (!message || sender.id !== browser.runtime.id || !sender.tab) return;
    const controller = new AbortController();
    controllers.set(message.requestId, controller);
    void relay(message, controller.signal).then(sendResponse).finally(() => controllers.delete(message.requestId));
    return true; // the answer is sent asynchronously
  });
});

async function relay(message: NonNullable<ReturnType<typeof parseTranscribeMessage>>, signal: AbortSignal): Promise<TranscribeResult> {
  const stored = await browser.storage.local.get([API_KEY, VIDEO_LANGUAGE_KEY]);
  const apiUrl = typeof stored[API_KEY] === "string" ? stored[API_KEY] : DEFAULT_API;
  const origin = apiOrigin(apiUrl);
  // Granted by the popup when the user starts subtitles; without it the request would fail as a CORS error.
  if (!origin || !(await browser.permissions.contains({ origins: [`${origin}/*`] }))) return { error: "permission" };
  return transcribeChunk(message, createApiClient({ baseUrl: apiUrl, retries: 1, timeoutMs: 20_000 }), signal, parseVideoLanguage(stored[VIDEO_LANGUAGE_KEY]));
}
