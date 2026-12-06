import { defineConfig } from "wxt";

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Sous-titrage Olympe",
    description: "Sous-titres automatiques pour les vidéos des sites web, avec taille du texte, contraste et police lisible réglables.",
    // activeTab + scripting: the page is touched only after the user opens the popup on it.
    permissions: ["storage", "activeTab", "scripting"],
    // Asked at runtime only: the Olympe API origin on "Start subtitles", every site on the opt-in toggle.
    optional_host_permissions: ["http://*/*", "https://*/*"],
    action: { default_title: "Sous-titrage Olympe" },
  },
});
