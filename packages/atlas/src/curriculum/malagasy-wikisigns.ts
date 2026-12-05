import type { SignItem } from "@olympe/contracts";
import raw from "../data/signs.mg.json";

type RawEntry = { id: string; glose: string; url: string; locale: string; source: string; license: string; youtubeId: string | null };

const entries = raw as RawEntry[];

/** Sign items derived from the Wikisigns Malagasy dictionary (879 entries). */
export const malagasyWikisigns: SignItem[] = entries.map((e) => ({
  id: `mg-wikisigns-${e.glose.toLowerCase().replace(/\s+/g, "-")}`,
  slug: e.glose.toLowerCase().replace(/\s+/g, "-"),
  category: "greetings",
  signLanguage: "mlg",
  movementType: "static",
  difficulty: 1,
  translations: { en: e.glose, fr: e.glose, mg: e.glose },
  gestureDescription: { en: e.glose, fr: e.glose, mg: e.glose },
  media: {
    kind: "video",
    src: e.youtubeId ? `https://www.youtube.com/embed/${e.youtubeId}` : "/media/atlas/placeholder/letter-a.png",
    alt: { en: e.glose, fr: e.glose, mg: e.glose },
    captions: { en: e.glose, fr: e.glose, mg: e.glose },
    placeholder: !e.youtubeId,
    loop: false,
    slowMotionAvailable: false,
  },
  validatedBySigner: false,
  status: "draft",
}));
