import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { applyComfort, parseComfort, STORAGE_KEY } from "../lib/comfort";

declare global {
  interface Window {
    __olympeLoaded?: boolean;
  }
}

export default defineContentScript({
  // Not in the manifest: the popup injects it into the active tab (activeTab), or it is registered
  // on every site only after the user grants that optional permission.
  registration: "runtime",
  matches: ["<all_urls>"],
  runAt: "document_start",
  async main() {
    // The popup injects this file each time it opens: wire the page only once.
    if (window.__olympeLoaded) return;
    window.__olympeLoaded = true;

    const stored = await browser.storage.local.get(STORAGE_KEY);
    applyComfort(document, parseComfort(stored[STORAGE_KEY]));
    // Settings live in storage only, so every open tab follows a change made in the popup.
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && STORAGE_KEY in changes) applyComfort(document, parseComfort(changes[STORAGE_KEY].newValue));
    });
  },
});
