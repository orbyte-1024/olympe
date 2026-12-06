import { atlasCurriculumSchema, type AtlasCurriculum } from "@olympe/contracts";
import { seedExercises } from "./exercises";
import { seedLessons, seedTracks } from "./lessons";
import { DEMO_SIGN_LANGUAGE, seedSigns } from "./signs";
import { malagasySignItems } from "./malagasy-wikisigns";

/** Raw seed data, before validation. */
const rawCurriculum = {
  version: 1,
  tracks: seedTracks,
  lessons: seedLessons,
  exercises: seedExercises,
  signs: [...seedSigns, ...malagasySignItems],
};

/**
 * The Atlas seed curriculum.
 *
 * Validated once at module load against `atlasCurriculumSchema`, so a broken
 * seed fails fast in every consumer (web, mobile, API) instead of surfacing
 * as a runtime bug in the lesson player.
 */
export const atlasCurriculum: AtlasCurriculum =
  atlasCurriculumSchema.parse(rawCurriculum);

export { DEMO_SIGN_LANGUAGE, seedExercises, seedLessons, seedSigns, seedTracks };
export {
  MADAGASCAR_SIGN_LANGUAGE,
  malagasySignItems,
  malagasyWikisigns,
  malagasyDictionaryByLetter,
} from "./malagasy-wikisigns";
