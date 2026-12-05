import { defineConfig } from "wxt";

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Olympe Reading Comfort",
    description: "Larger text, high contrast, a readable font, calmer motion, read-aloud and automatic video subtitles on any website.",
    // activeTab + scripting: the page is touched only after the user opens the popup on it.
    permissions: ["storage", "activeTab", "scripting"],
    // Asked at runtime only: the Olympe API origin on "Simplify selection", every site on the opt-in toggle.
    optional_host_permissions: ["http://*/*", "https://*/*"],
    action: { default_title: "Olympe" },
  },
});
