import type { SignItem } from "@olympe/contracts";
import raw from "../data/signs.mg.json";

/** ISO 639-3 code of Madagascar Sign Language (Tenin'ny tanana malagasy). */
export const MADAGASCAR_SIGN_LANGUAGE = "mzc";

/**
 * One entry of the Wikisigns Malagasy dictionary: a Malagasy gloss and the YouTube video of
 * its sign. Wikisigns content is CC BY-SA 4.0, so any screen that shows an entry must credit
 * "Wikisigns" with a link to `url` and the license (see ../data/CREDITS.md).
 */
export type WikisignsEntry = {
  id: string;
  glose: string;
  url: string;
  youtubeId: string | null;
  locale: "mg";
  source: "wikisigns";
  license: "CC BY-SA 4.0";
};

// Imported from "@olympe/atlas/wikisigns-mg" by callers that only need the raw dictionary,
// so the 200 KB of data stays out of every bundle that does not use it.
export const malagasyWikisigns = raw as WikisignsEntry[];

/**
 * Lesson-ready signs derived from the raw dictionary.
 *
 * The dictionary has no French or English translations yet, so every locale
 * reuses the Malagasy gloss. Media point at the YouTube embed: the web player
 * renders it in an iframe and the mobile player opens it in a browser.
 * Nothing here is validated by a signer, so it stays draft.
 */
export const malagasySignItems: SignItem[] = malagasyWikisigns.map((entry) => {
  const gloss = { en: entry.glose, fr: entry.glose, mg: entry.glose };
  return {
    id: entry.id,
    slug: entry.glose.toLowerCase().replace(/\s+/g, "-"),
    category: "greetings",
    signLanguage: MADAGASCAR_SIGN_LANGUAGE,
    movementType: entry.youtubeId !== null ? "dynamic" : "static",
    difficulty: 1,
    translations: gloss,
    gestureDescription: gloss,
    media: entry.youtubeId !== null
      ? {
          kind: "video",
          src: `https://www.youtube.com/embed/${entry.youtubeId}`,
          alt: gloss,
          captions: gloss,
          placeholder: false,
          loop: false,
          slowMotionAvailable: false,
        }
      : {
          kind: "image",
          src: "/media/atlas/placeholder/letter-a.png",
          alt: gloss,
          captions: gloss,
          placeholder: true,
          loop: false,
          slowMotionAvailable: false,
        },
    validatedBySigner: false,
    status: "draft",
  };
});

/**
 * Malagasy dictionary signs grouped by their first letter, for the A-Z browser.
 * Empty letters are omitted; words whose first character is not A-Z go under "#".
 */
export function malagasyDictionaryByLetter(): Record<string, SignItem[]> {
  const groups: Record<string, SignItem[]> = {};
  for (const sign of [...malagasySignItems].sort((left, right) =>
    left.translations.mg.localeCompare(right.translations.mg, "mg"),
  )) {
    const first = sign.translations.mg.trim().charAt(0).toUpperCase();
    const letter = /^[A-Z]$/.test(first) ? first : "#";
    (groups[letter] ??= []).push(sign);
  }
  return groups;
}
