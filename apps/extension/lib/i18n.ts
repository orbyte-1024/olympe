export type Locale = "fr" | "mg" | "en";
export const LOCALES: Locale[] = ["fr", "mg", "en"];

const en = {
  title: "Olympe reading comfort",
  language: "Language",
  languages: { fr: "Français", mg: "Malagasy", en: "English" },
  textSize: "Text size",
  sizes: { normal: "Normal", large: "Large", "extra-large": "Extra large" },
  contrast: "Contrast",
  contrasts: { standard: "Standard", "high-contrast": "High contrast", "soft-sepia": "Soft sepia" },
  readableFont: "Readable font",
  reduceMotion: "Reduce motion",
  readAloud: "Read aloud",
  readHint: "Reads the selected text, or the main content of the page.",
  play: "Play",
  pause: "Pause",
  resume: "Resume",
  stop: "Stop",
  simplify: "Simplify selection",
  simplifyHint: "Only the text you selected is sent to Olympe.",
  simplifying: "Simplifying…",
  noSelection: "Select some text on the page first.",
  simplifiedLocal: "Olympe is unreachable: here is a shortened excerpt made offline.",
  truncated: "Only the first 900 characters were used.",
  reset: "Reset this page",
  settings: "Settings",
  everySite: "Apply on every website automatically",
  everySiteHint: "Asks the browser for access to all websites. Without it, settings apply when you open this popup.",
  apiUrl: "Olympe web app address",
  restricted: "This page is protected by the browser: open a regular website to use Olympe.",
};

export type Messages = typeof en;

// Malagasy wording reuses the web app's comfort panel; to be proofread by a native speaker before release.
const mg: Messages = {
  title: "Fampiononana amin’ny famakiana Olympe",
  language: "Fiteny",
  languages: { fr: "Frantsay", mg: "Malagasy", en: "Anglisy" },
  textSize: "Haben’ny soratra",
  sizes: { normal: "Antonony", large: "Lehibe", "extra-large": "Lehibe be" },
  contrast: "Fifanohitra",
  contrasts: { standard: "Mahazatra", "high-contrast": "Fifanohitra avo", "soft-sepia": "Sepia malefaka" },
  readableFont: "Endri-tsoratra mora vakina",
  reduceMotion: "Ahena ny fihetsika",
  readAloud: "Vakio mafy",
  readHint: "Vakiana ny soratra nofidianao, na ny votoatin’ny pejy.",
  play: "Vakio",
  pause: "Ato kely",
  resume: "Tohizo",
  stop: "Ajanony ny famakiana",
  simplify: "Hatsory ny soratra nofidiana",
  simplifyHint: "Ny soratra nofidianao ihany no alefa any amin’ny Olympe.",
  simplifying: "Am-panatsorana…",
  noSelection: "Mifidiana soratra eo amin’ny pejy aloha.",
  simplifiedLocal: "Tsy tratra ny Olympe: ity misy sombiny fohy natao tsy misy tambajotra.",
  truncated: "Ny litera 900 voalohany ihany no nampiasaina.",
  reset: "Averina amin’ny laoniny ity pejy ity",
  settings: "Fikirakirana",
  everySite: "Ampiharo ho azy amin’ny tranonkala rehetra",
  everySiteHint: "Mangataka fahazoan-dalana amin’ny tranonkala rehetra. Raha tsy izany, mihatra ny safidy rehefa sokafanao ity varavarankely ity.",
  apiUrl: "Adiresin’ny fampiharana Olympe",
  restricted: "Arovan’ny mpitety ity pejy ity: sokafy tranonkala mahazatra hampiasana ny Olympe.",
};

const fr: Messages = {
  title: "Confort de lecture Olympe",
  language: "Langue",
  languages: { fr: "Français", mg: "Malagasy", en: "English" },
  textSize: "Taille du texte",
  sizes: { normal: "Normale", large: "Grande", "extra-large": "Très grande" },
  contrast: "Contraste",
  contrasts: { standard: "Standard", "high-contrast": "Contraste élevé", "soft-sepia": "Sépia doux" },
  readableFont: "Police lisible",
  reduceMotion: "Réduire les animations",
  readAloud: "Lecture à voix haute",
  readHint: "Lit le texte sélectionné, ou le contenu principal de la page.",
  play: "Lire",
  pause: "Pause",
  resume: "Reprendre",
  stop: "Arrêter",
  simplify: "Simplifier la sélection",
  simplifyHint: "Seul le texte sélectionné est envoyé à Olympe.",
  simplifying: "Simplification…",
  noSelection: "Sélectionnez d’abord du texte sur la page.",
  simplifiedLocal: "Olympe est injoignable : voici un extrait raccourci hors ligne.",
  truncated: "Seuls les 900 premiers caractères ont été utilisés.",
  reset: "Réinitialiser cette page",
  settings: "Réglages",
  everySite: "Appliquer automatiquement sur tous les sites",
  everySiteHint: "Demande au navigateur l’accès à tous les sites. Sinon, les réglages s’appliquent à l’ouverture de ce menu.",
  apiUrl: "Adresse de l’application Olympe",
  restricted: "Cette page est protégée par le navigateur : ouvrez un site classique pour utiliser Olympe.",
};

export const MESSAGES: Record<Locale, Messages> = { fr, mg, en };

export function detectLocale(language: string): Locale {
  const base = language.slice(0, 2).toLowerCase();
  return LOCALES.includes(base as Locale) ? (base as Locale) : "fr";
}
