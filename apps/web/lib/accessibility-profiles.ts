import { DEFAULTS, type Preferences } from "./preferences";

export type ProfileId = "lowVision" | "dyslexia" | "motion";

/** One tap sets the reading settings a need usually calls for; each stays adjustable after. */
export const PROFILES: Record<ProfileId, Partial<Preferences>> = {
  lowVision: { textSize: "l", contrast: true },
  dyslexia: { dyslexiaFont: true },
  motion: { reduceMotion: true },
};

/** A profile is on when every setting it sets has its value, however it got there. */
export function isProfileOn(preferences: Preferences, id: ProfileId): boolean {
  return Object.entries(PROFILES[id]).every(([key, value]) => preferences[key as keyof Preferences] === value);
}

/** Turning a profile on applies its settings; turning it off puts those settings back to default. */
export function toggleProfile(preferences: Preferences, id: ProfileId): Partial<Preferences> {
  if (!isProfileOn(preferences, id)) return PROFILES[id];
  return Object.fromEntries(Object.keys(PROFILES[id]).map((key) => [key, DEFAULTS[key as keyof Preferences]]));
}
