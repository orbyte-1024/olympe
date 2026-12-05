// Reading comfort engine: one scoped <style> plus data attributes on <html>, removed without a trace on reset.

export type TextSize = "normal" | "large" | "extra-large";
export type Contrast = "standard" | "high-contrast" | "soft-sepia";

export type Comfort = {
  textSize: TextSize;
  contrast: Contrast;
  readableFont: boolean;
  reduceMotion: boolean;
};

export const DEFAULT_COMFORT: Comfort = { textSize: "normal", contrast: "standard", readableFont: false, reduceMotion: false };

export const STORAGE_KEY = "olympe:comfort";
export const STYLE_ID = "olympe-reading-comfort";
const ATTRIBUTES = ["data-olympe-text", "data-olympe-contrast", "data-olympe-font", "data-olympe-motion"] as const;

const TEXT_SIZES: TextSize[] = ["normal", "large", "extra-large"];
const CONTRASTS: Contrast[] = ["standard", "high-contrast", "soft-sepia"];

/** Storage is untrusted input: anything unexpected falls back to the default. */
export function parseComfort(raw: unknown): Comfort {
  const value = (raw ?? {}) as Partial<Record<keyof Comfort, unknown>>;
  return {
    textSize: TEXT_SIZES.includes(value.textSize as TextSize) ? (value.textSize as TextSize) : "normal",
    contrast: CONTRASTS.includes(value.contrast as Contrast) ? (value.contrast as Contrast) : "standard",
    readableFont: value.readableFont === true,
    reduceMotion: value.reduceMotion === true,
  };
}

const TEXT = "p, li, dd, dt, td, th, blockquote, figcaption, label, h1, h2, h3, h4, h5, h6";
// Only outermost text blocks are zoomed, so nested ones (li > p) do not compound.
const OUTER_TEXT = `:where(${TEXT}):not(:where(${TEXT}) *)`;
const ICONS = '[class*="icon"], [class*="Icon"], [class*="material-symbols"], [aria-hidden="true"], code, pre, kbd, samp';

// Every rule is keyed on an attribute this extension owns, so the page's own CSS is untouched until a setting is on.
export const COMFORT_CSS = `
html[data-olympe-text="large"] ${OUTER_TEXT} { zoom: 1.2; }
html[data-olympe-text="extra-large"] ${OUTER_TEXT} { zoom: 1.4; }
html[data-olympe-text]:not([data-olympe-text="normal"]) :where(${TEXT}) {
  line-height: 1.7 !important; letter-spacing: 0.02em !important; word-spacing: 0.08em !important;
}
html[data-olympe-contrast="high-contrast"] *:not(img, video, canvas, svg, svg *, picture) {
  background-color: #000 !important; color: #fff !important; border-color: #fff !important;
  background-image: none !important; text-shadow: none !important; box-shadow: none !important;
}
html[data-olympe-contrast="high-contrast"] a, html[data-olympe-contrast="high-contrast"] a * {
  color: #ff0 !important; text-decoration: underline !important;
}
html[data-olympe-contrast="high-contrast"] :focus-visible { outline: 3px solid #ff0 !important; outline-offset: 2px !important; }
html[data-olympe-contrast="soft-sepia"] { filter: sepia(0.35) brightness(0.97) contrast(0.95); background: #f4ecd8; }
html[data-olympe-font="readable"] *:not(${ICONS}) {
  font-family: "Atkinson Hyperlegible", Verdana, Tahoma, "Segoe UI", sans-serif !important;
  letter-spacing: 0.04em !important; word-spacing: 0.12em !important;
}
html[data-olympe-motion="reduce"] *, html[data-olympe-motion="reduce"] *::before, html[data-olympe-motion="reduce"] *::after {
  animation-duration: 0.01ms !important; animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important; scroll-behavior: auto !important;
}
html[data-olympe-motion="reduce"] { scroll-behavior: auto !important; }
`;

/** Applies a comfort profile to a document; the default profile leaves the page exactly as it was. */
export function applyComfort(doc: Document, comfort: Comfort): void {
  const isDefault = JSON.stringify(comfort) === JSON.stringify(DEFAULT_COMFORT);
  if (isDefault) return resetComfort(doc);

  const root = doc.documentElement;
  root.setAttribute("data-olympe-text", comfort.textSize);
  root.setAttribute("data-olympe-contrast", comfort.contrast);
  toggle(root, "data-olympe-font", comfort.readableFont && "readable");
  toggle(root, "data-olympe-motion", comfort.reduceMotion && "reduce");

  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = COMFORT_CSS;
    (doc.head ?? root).append(style);
  }
}

export function resetComfort(doc: Document): void {
  for (const name of ATTRIBUTES) doc.documentElement.removeAttribute(name);
  doc.getElementById(STYLE_ID)?.remove();
}

function toggle(element: Element, name: string, value: string | false) {
  if (value) element.setAttribute(name, value);
  else element.removeAttribute(name);
}
