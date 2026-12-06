/** Length of each recorded slice: short enough to feel live, long enough to hold a phrase. */
export const CAPTION_SLICE_MS = 6000;

// Speech-to-text models invent these credits over silence or noise; they are never real speech.
const HALLUCINATIONS = [
  /sous-titr(es|age)/i,
  /amara\.org/i,
  /merci d['’]avoir regardé/i,
  /thanks? (you )?for watching/i,
  /subtitles? by/i,
  /^\W*$/,
];

/** The text worth showing from one slice, or null when it is empty or a known hallucination. */
export function cleanCaption(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed || HALLUCINATIONS.some((pattern) => pattern.test(trimmed))) return null;
  return trimmed;
}

/** Appends one slice to the running captions, keeping only the most recent ones. */
export function appendCaption(lines: readonly string[], text: string, keep = 40): string[] {
  const caption = cleanCaption(text);
  if (caption === null) return [...lines];
  return [...lines, caption].slice(-keep);
}
