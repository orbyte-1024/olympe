import { MODULES, type CorridorModule } from "@/config/corridor";
import type { SectionContent } from "@/config/content";

export type Step = {
  module: CorridorModule;
  section: SectionContent;
  index: number;
};

/**
 * Associe chaque module activé à son contenu, dans l'ordre du couloir.
 * Un module sans texte correspondant est ignoré : la numérotation reste cohérente.
 */
export function buildJourney(sections: readonly SectionContent[], hero: SectionContent): Step[] {
  const byId = new Map<string, SectionContent>([[hero.id, hero], ...sections.map((section) => [section.id, section] as const)]);
  return MODULES.filter((module) => module.enabled).flatMap((module) => {
    const section = byId.get(module.sectionId);
    return section ? [{ module, section, index: 0 }] : [];
  }).map((step, index) => ({ ...step, index }));
}
