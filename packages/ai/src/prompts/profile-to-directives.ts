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

/** Fields that must never influence prompt content. */
const SENSITIVE_KEY_PATTERN = /(name|email|phone|contact|address|health|diagnos|medical|note|comment|free.?form)/i;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Keeps only known, non-sensitive preference fields. Unknown or sensitive keys are dropped. */
export function sanitizeAccessibilityPreferences(input: unknown): AccessibilityPreferences {
  const source = isPlainObject(input) ? input : {};
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) continue;
    // Only primitive enum values are accepted; objects/arrays/long strings are never copied.
    if (typeof value === "string") safe[key] = value;
  }
  const parsed = AccessibilityPreferencesSchema.safeParse(safe);
  return parsed.success ? parsed.data : AccessibilityPreferencesSchema.parse({});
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
