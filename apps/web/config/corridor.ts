export type ModuleKind =
  | "library"
  | "frames"
  | "statue"
  | "door"
  | "shelves"
  | "lightpanel"
  | "mirror"
  | "cta";

export type CorridorModule = {
  id: string;
  kind: ModuleKind;
  sectionId: string;
  enabled: boolean;
};

/**
 * Géométrie de la coupe. Le mur du fond est en z = 0, la caméra face à lui,
 * sans aucune inclinaison. Modifier ces valeurs ici suffit à recadrer la scène.
 */
export const CORRIDOR = {
  moduleWidth: 4.2,
  height: 5.4,
  wallDepth: 0.3,
  floorDepth: 7.5,
  cameraHeight: 2.62,
  cameraDistance: 6,
  cameraDistanceNarrow: 5.6,
  fov: 56,
  overscan: 1.4,
  // Panneau des liens : largeur utile du mur final, en unités monde.
  ctaWidth: 3.1,
  ctaHeight: 2.5,
} as const;

// Réordonner ou désactiver un module se fait ici : la scène lit cette liste.
// sectionId doit correspondre à un id de content/landing.fr.ts.
export const MODULES: readonly CorridorModule[] = [
  { id: "m1-bibliotheque", kind: "library", sectionId: "ouverture", enabled: true },
  { id: "m2-constat", kind: "frames", sectionId: "constat", enabled: true },
  { id: "m3-voix", kind: "statue", sectionId: "voix", enabled: true },
  { id: "m4-porte", kind: "door", sectionId: "acces", enabled: true },
  { id: "m5-etageres", kind: "shelves", sectionId: "confort", enabled: true },
  { id: "m6-panneau", kind: "lightpanel", sectionId: "langage", enabled: true },
  { id: "m7-miroir", kind: "mirror", sectionId: "terrain", enabled: true },
  { id: "m8-liens", kind: "cta", sectionId: "liens", enabled: true },
];

// Les deux seuls logos admis sur les cadres du mur final. In Charge Madagascar
// n'apparaît que dans la mention « Organisé par » du pied de page.
export const WALL_LOGOS = [
  { src: "/logos/red-shalk.svg", name: "Red Shalk Inclusion" },
  { src: "/logos/jci-antananarivo.svg", name: "JCI Antananarivo" },
] as const;
