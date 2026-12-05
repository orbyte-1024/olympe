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

// Kept as raw entries, not lesson signs: there are no French or English translations, no
// gesture descriptions and no categories yet, and a YouTube page cannot play in <video> or
// expo-video. Imported from "@olympe/atlas/wikisigns-mg" only, so the 200 KB of data stays
// out of every bundle that does not use it.
export const malagasyWikisigns = raw as WikisignsEntry[];
