import type { AtlasAccessibilitySettings } from './atlas-accessibility';

export type ProfileId = 'lowVision' | 'dyslexia' | 'motion';
type Settings = Pick<AtlasAccessibilitySettings, 'textSize' | 'contrast' | 'dyslexiaFont' | 'reduceMotion'>;

export const PROFILE_LABELS: Record<ProfileId, string> = {
  lowVision: 'Je vois mal',
  dyslexia: 'Dyslexie',
  motion: 'Mouvements gênants',
};

/** One tap sets the reading settings a need usually calls for; each stays adjustable after. */
const PROFILES: Record<ProfileId, Partial<Settings>> = {
  lowVision: { textSize: 'l', contrast: 'high' },
  dyslexia: { dyslexiaFont: true },
  motion: { reduceMotion: true },
};

const DEFAULTS: Settings = { textSize: 'm', contrast: 'normal', dyslexiaFont: false, reduceMotion: false };

/** A profile is on when every setting it sets has its value, however it got there. */
export function isProfileOn(settings: Settings, id: ProfileId): boolean {
  return Object.entries(PROFILES[id]).every(([key, value]) => settings[key as keyof Settings] === value);
}

/** Turning a profile on applies its settings; turning it off puts those settings back to default. */
export function toggleProfile(settings: Settings, id: ProfileId): Partial<Settings> {
  if (!isProfileOn(settings, id)) return PROFILES[id];
  return Object.fromEntries(Object.keys(PROFILES[id]).map((key) => [key, DEFAULTS[key as keyof Settings]]));
}
