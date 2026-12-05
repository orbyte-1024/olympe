import { createApiClient } from "@olympe/contracts";
import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { API_KEY, apiOrigin, DEFAULT_API, parseTranscribeMessage, transcribeChunk, type TranscribeResult } from "../lib/transcribe";

// Content scripts are bound by the page's CORS rules, so subtitle audio reaches the Olympe API through here.
export default defineBackground(() => {
  browser.runtime.onMessage.addListener((raw: unknown, sender, sendResponse) => {
    const message = parseTranscribeMessage(raw);
    if (!message || sender.id !== browser.runtime.id || !sender.tab) return;
    void relay(message).then(sendResponse);
    return true; // the answer is sent asynchronously
  });
});

async function relay(message: NonNullable<ReturnType<typeof parseTranscribeMessage>>): Promise<TranscribeResult> {
  const stored = await browser.storage.local.get(API_KEY);
  const apiUrl = typeof stored[API_KEY] === "string" ? stored[API_KEY] : DEFAULT_API;
  const origin = apiOrigin(apiUrl);
  // Granted by the popup when the user starts subtitles; without it the request would fail as a CORS error.
  if (!origin || !(await browser.permissions.contains({ origins: [`${origin}/*`] }))) return { error: "permission" };
  return transcribeChunk(message, createApiClient({ baseUrl: apiUrl, retries: 1, timeoutMs: 20_000 }));
}
