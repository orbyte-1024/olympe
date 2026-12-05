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
