/** Length of one recorded slice: short enough to feel live, long enough to hold whole words. */
export const CAPTION_SLICE_MS = 6_000;
/** Lines kept on screen and in memory; older ones are dropped. Nothing is stored on disk. */
export const MAX_CAPTION_LINES = 200;

// Whisper invents these on silence or noise (credits from its training subtitles, sound tags).
const HALLUCINATIONS = [
  /^\[[^\]]*\]$/,
  /^\([^)]*\)$/,
  /^\*[^*]*\*$/,
  /sous-titr(es|age).*(amara|communaut|radio-canada)/i,
  /^merci d['’]avoir regardé/i,
  /^thanks? for watching/i,
  /^(subtitles|captions) by/i,
];

/** The text worth showing from one slice, or null for silence and Whisper's invented lines. */
export function cleanCaption(text: string): string | null {
  const line = text.replace(/\s+/g, ' ').trim();
  if (!line || HALLUCINATIONS.some((pattern) => pattern.test(line))) return null;
  return line;
}

/** Appends a slice's text, keeping only the most recent lines. */
export function appendCaption(lines: string[], text: string, max = MAX_CAPTION_LINES): string[] {
  const line = cleanCaption(text);
  if (line === null) return lines;
  return [...lines, line].slice(-max);
}
