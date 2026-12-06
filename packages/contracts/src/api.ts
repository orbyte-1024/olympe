import { z } from "zod";

// Request and response contracts of the web API, shared by the web client and the mobile app.

export const localeSchema = z.enum(["fr", "mg", "en"]);
export type ApiLocale = z.infer<typeof localeSchema>;

// Only the request text and the UI locale reach the server: no preferences, profile or health data.
export const assistantRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(1000),
    locale: localeSchema,
  })
  .strict();

export const assistantActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("set_language"), locale: localeSchema }),
  z.object({ type: z.literal("change_text_size"), step: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ type: z.literal("read_page") }),
  z.object({ type: z.literal("stop_reading") }),
]);

export const assistantResponseSchema = z.object({
  reply: z.string(),
  actions: z.array(assistantActionSchema),
  /** Tool calls refused before dispatch, e.g. "unknown:delete_account". */
  rejected: z.array(z.string()),
  source: z.enum(["ai", "fallback"]),
});

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export type AssistantAction = z.infer<typeof assistantActionSchema>;
export type AssistantResponse = z.infer<typeof assistantResponseSchema>;

// Sentence builder: a few typed words in, one sentence out. Only the words and the locale are sent.
export const COMPOSE_MAX_CHARS = 300;
export const composeRequestSchema = z
  .object({
    words: z.string().trim().min(1).max(COMPOSE_MAX_CHARS),
    locale: localeSchema,
  })
  .strict();
export const composeResponseSchema = z.object({ sentence: z.string().min(1) });

export type ComposeRequest = z.infer<typeof composeRequestSchema>;
export type ComposeResponse = z.infer<typeof composeResponseSchema>;

export const faqResponseSchema = z.object({
  locale: localeSchema,
  items: z.array(z.object({ key: z.string(), question: z.string(), answer: z.string() })),
});
export type FaqResponse = z.infer<typeof faqResponseSchema>;

// Telemetry carries product events only: no free text, no identifiers, no health data.
export const telemetryEventSchema = z
  .object({
    name: z.string().regex(/^[a-z][a-z0-9_.]{0,47}$/),
    at: z.number().int().positive(),
    props: z.record(z.string().max(40), z.union([z.string().max(80), z.number(), z.boolean()])).optional(),
  })
  .strict()
  .refine((event) => Object.keys(event.props ?? {}).length <= 10, "too many props");

export const telemetryBatchSchema = z.object({ events: z.array(telemetryEventSchema).min(1).max(50) }).strict();
export const telemetryResponseSchema = z.object({ accepted: z.number().int().nonnegative() });

export type TelemetryEvent = z.infer<typeof telemetryEventSchema>;

// Voice dictation: audio is sent as multipart/form-data (`audio` file, optional `language`).
// Limits are shared so clients stop recording before the server would refuse the upload.
export const STT_MAX_SECONDS = 60;
export const STT_MAX_BYTES = 5 * 1024 * 1024;
export const STT_AUDIO_TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/m4a", "audio/x-m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/mpeg"] as const;
export const transcriptionSegmentSchema = z.object({ start: z.number(), end: z.number(), text: z.string() });
export const transcriptionResponseSchema = z.object({ text: z.string(), segments: z.array(transcriptionSegmentSchema).optional() });
export type TranscriptionResponse = z.infer<typeof transcriptionResponseSchema>;

// Error envelope of every route: a stable code, field paths for invalid input, never a stack.
export const apiErrorBodySchema = z.object({
  error: z.string(),
  issues: z.array(z.object({ path: z.string(), code: z.string() })).optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

// Reading comfort settings saved with an account. Only display settings: the health-related
// columns of the profile (vision, hearing, motor, cognitive) are never sent or accepted here.
export const readingPreferencesSchema = z
  .object({
    textSize: z.enum(["s", "m", "l"]),
    contrast: z.boolean(),
    reduceMotion: z.boolean(),
    dyslexiaFont: z.boolean(),
    palette: z.enum(["neutral", "protanopia", "deuteranopia", "tritanopia"]),
  })
  .strict();
export type ReadingPreferences = z.infer<typeof readingPreferencesSchema>;

export const meResponseSchema = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string(), isAnonymous: z.boolean() }),
  /** Null until the account saves its settings once. */
  preferences: readingPreferencesSchema.nullable(),
});
export type MeResponse = z.infer<typeof meResponseSchema>;
