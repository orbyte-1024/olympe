import { z } from "zod";

export const accessibilityVisionValues = ["none", "low-vision", "blind"] as const;
export const accessibilityHearingValues = ["none", "hard-of-hearing", "deaf"] as const;
export const accessibilityMotorValues = ["none", "limited-mobility"] as const;
export const accessibilityCognitiveValues = ["none", "simplified-language", "focus-support"] as const;
export const accessibilityLocaleValues = ["fr", "mg", "en"] as const;
export const simplificationLevelValues = ["standard", "simple", "very-simple"] as const;

/**
 * User-declared accessibility preferences. Only non-identifying behavioral options are allowed.
 * Do not add names, contact details, health diagnoses, or free-form notes to this schema.
 */
export const AccessibilityPreferencesSchema = z
  .object({
    vision: z.enum(accessibilityVisionValues).default("none"),
    hearing: z.enum(accessibilityHearingValues).default("none"),
    motor: z.enum(accessibilityMotorValues).default("none"),
    cognitive: z.enum(accessibilityCognitiveValues).default("none"),
    preferredLocale: z.enum(accessibilityLocaleValues).default("fr"),
    simplificationLevel: z.enum(simplificationLevelValues).default("standard"),
  })
  .strict();

export type AccessibilityPreferences = z.infer<typeof AccessibilityPreferencesSchema>;

/** Partial input accepted from untrusted sources; unknown fields are ignored by the mapper. */
export type AccessibilityPreferencesInput = Partial<AccessibilityPreferences>;
