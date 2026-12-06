// Subtitle appearance: one source for the overlay on the video and the popup's preview, so both look the same.

export type SubtitlePosition = "top" | "middle" | "bottom";
export type SubtitleAlign = "left" | "center" | "right";
export type SubtitlePrefs = {
  /** Percent of the base size, which follows the video's height. */
  fontScale: number;
  textColor: string;
  backgroundColor: string;
  /** 0 to 1. */
  backgroundOpacity: number;
  position: SubtitlePosition;
  align: SubtitleAlign;
};

export const SUBTITLE_KEY = "olympe:subtitles";
export const POSITIONS: SubtitlePosition[] = ["top", "middle", "bottom"];
export const ALIGNS: SubtitleAlign[] = ["left", "center", "right"];
export const FONT_SCALE = { min: 50, max: 200, step: 10 };
// White on 75 % black: the broadcast default, at least 10:1 over any video frame.
export const DEFAULT_SUBTITLE_PREFS: SubtitlePrefs = {
  fontScale: 100,
  textColor: "#ffffff",
  backgroundColor: "#000000",
  backgroundOpacity: 0.75,
  position: "bottom",
  align: "center",
};

const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Storage is untrusted input: anything unexpected falls back to the default. */
export function parseSubtitlePrefs(raw: unknown): SubtitlePrefs {
  const value = (raw ?? {}) as Partial<Record<keyof SubtitlePrefs, unknown>>;
  const number = (input: unknown, fallback: number, min: number, max: number) =>
    typeof input === "number" && Number.isFinite(input) ? clamp(input, min, max) : fallback;
  const d = DEFAULT_SUBTITLE_PREFS;
  return {
    fontScale: number(value.fontScale, d.fontScale, FONT_SCALE.min, FONT_SCALE.max),
    textColor: typeof value.textColor === "string" && HEX.test(value.textColor) ? value.textColor.toLowerCase() : d.textColor,
    backgroundColor: typeof value.backgroundColor === "string" && HEX.test(value.backgroundColor) ? value.backgroundColor.toLowerCase() : d.backgroundColor,
    backgroundOpacity: number(value.backgroundOpacity, d.backgroundOpacity, 0, 1),
    position: POSITIONS.includes(value.position as SubtitlePosition) ? (value.position as SubtitlePosition) : d.position,
    align: ALIGNS.includes(value.align as SubtitleAlign) ? (value.align as SubtitleAlign) : d.align,
  };
}

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)) as [number, number, number];
}

function luminance([r, g, b]: number[]): number {
  const [lr, lg, lb] = [r!, g!, b!].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
}

/** WCAG contrast at the closest attainable composite luminance over any video frame. */
export function worstContrast({ textColor, backgroundColor, backgroundOpacity }: SubtitlePrefs): number {
  const text = rgb(textColor);
  const background = rgb(backgroundColor);
  const over = (frame: number) => background.map((channel) => channel * backgroundOpacity + frame * (1 - backgroundOpacity));
  const low = luminance(over(0));
  const high = luminance(over(255));
  const textLuminance = luminance(text);
  // Every intermediate luminance between the black and white composites is attainable
  // by a grayscale frame. Contrast is minimized at the composite nearest the text.
  const nearest = clamp(textLuminance, low, high);
  return (Math.max(textLuminance, nearest) + 0.05) / (Math.min(textLuminance, nearest) + 0.05);
}

/** Style of the caption box, in CSS property names usable by both the DOM and React. */
export function lineStyle(prefs: SubtitlePrefs, baseFontPx: number) {
  const [r, g, b] = rgb(prefs.backgroundColor);
  return {
    fontSize: `${Math.round((baseFontPx * prefs.fontScale) / 100)}px`,
    color: prefs.textColor,
    backgroundColor: `rgba(${r}, ${g}, ${b}, ${prefs.backgroundOpacity})`,
    textAlign: prefs.align,
    // A halo in the background colour keeps letters apart from the video when the box is see-through.
    textShadow: `0 0 0.15em ${prefs.backgroundColor}, 0 0 0.3em ${prefs.backgroundColor}`,
  } as const;
}

const FLEX = { top: "flex-start", middle: "center", bottom: "flex-end", left: "flex-start", center: "center", right: "flex-end" } as const;

/** Where the caption box sits on the video. */
export function frameStyle(prefs: SubtitlePrefs) {
  return { justifyContent: FLEX[prefs.position], alignItems: FLEX[prefs.align] } as const;
}
