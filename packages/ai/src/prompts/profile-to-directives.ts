import {
  AccessibilityPreferencesSchema,
  type AccessibilityPreferences,
  type AccessibilityPreferencesInput,
} from "./accessibility-profile";

export type AccessibilityDirectives = {
  locale: AccessibilityPreferences["preferredLocale"];
  simplificationLevel: AccessibilityPreferences["simplificationLevel"];
  directives: string[];
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const PREFERENCE_FIELDS = Object.keys(AccessibilityPreferencesSchema.shape) as (keyof AccessibilityPreferences)[];

/**
 * Keeps only the known preference fields, validated one by one. Anything else (names, contact
 * details, health notes, free-form text) is never read. An invalid value falls back to that
 * field's default without discarding the other valid preferences.
 */
export function sanitizeAccessibilityPreferences(input: unknown): AccessibilityPreferences {
  const source = isPlainObject(input) ? input : {};
  const safe = defaultAccessibilityPreferences() as Record<keyof AccessibilityPreferences, unknown>;
  for (const field of PREFERENCE_FIELDS) {
    if (!Object.hasOwn(source, field)) continue;
    const parsed = AccessibilityPreferencesSchema.shape[field].safeParse(source[field]);
    if (parsed.success) safe[field] = parsed.data;
  }
  return safe as AccessibilityPreferences;
}

const VISION_DIRECTIVES: Record<AccessibilityPreferences["vision"], string | null> = {
  none: null,
  "low-vision": "Use clear structure and explicit labels. Avoid relying on color or position alone.",
  blind: "Describe visual elements in text. Do not rely on images, icons, or spatial references alone.",
};

const HEARING_DIRECTIVES: Record<AccessibilityPreferences["hearing"], string | null> = {
  none: null,
  "hard-of-hearing": "Do not rely on audio-only cues. Provide text equivalents for sound-based information.",
  deaf: "Never rely on audio. Provide complete text equivalents for any audio or spoken content.",
};

const MOTOR_DIRECTIVES: Record<AccessibilityPreferences["motor"], string | null> = {
  none: null,
  "limited-mobility": "Prefer short answers with clear numbered steps. Avoid instructions that require precise or rapid actions.",
};

const COGNITIVE_DIRECTIVES: Record<AccessibilityPreferences["cognitive"], string | null> = {
  none: null,
  "simplified-language": "Use plain language and short sentences. Explain one idea at a time.",
  "focus-support": "Keep answers focused and brief. Use short lists and avoid unnecessary detail.",
};

const SIMPLIFICATION_DIRECTIVES: Record<AccessibilityPreferences["simplificationLevel"], string | null> = {
  standard: null,
  simple: "Simplify wording. Prefer common words and short sentences.",
  "very-simple": "Use very simple words and very short sentences. Keep each sentence to one idea.",
};

const LOCALE_DIRECTIVES: Record<AccessibilityPreferences["preferredLocale"], string> = {
  fr: "Reply in French unless the user explicitly asks for another language.",
  mg: "Reply in Malagasy unless the user explicitly asks for another language.",
  en: "Reply in English unless the user explicitly asks for another language.",
};

/**
 * Converts preferences into abstract behavioral directives. The returned object contains no
 * user identifiers, no contact details, no health data, and no free-form text.
 */
export function toAccessibilityDirectives(input: unknown): AccessibilityDirectives {
  const preferences = sanitizeAccessibilityPreferences(input);
  const directives = [
    VISION_DIRECTIVES[preferences.vision],
    HEARING_DIRECTIVES[preferences.hearing],
    MOTOR_DIRECTIVES[preferences.motor],
    COGNITIVE_DIRECTIVES[preferences.cognitive],
    SIMPLIFICATION_DIRECTIVES[preferences.simplificationLevel],
    LOCALE_DIRECTIVES[preferences.preferredLocale],
  ].filter((value): value is string => Boolean(value));

  return {
    locale: preferences.preferredLocale,
    simplificationLevel: preferences.simplificationLevel,
    directives,
  };
}

export function defaultAccessibilityPreferences(): AccessibilityPreferences {
  return AccessibilityPreferencesSchema.parse({});
}

export type { AccessibilityPreferencesInput };
