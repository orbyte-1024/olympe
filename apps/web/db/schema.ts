import type { AtlasReviewItem } from "@olympe/contracts";
import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// Values mirror the runtime contracts: apps/web/lib/preferences.ts,
// packages/ai/src/prompts/accessibility-profile.ts and packages/contracts/src/atlas.ts.
export const localeEnum = pgEnum("locale", ["fr", "mg", "en"]);
export const textSizeEnum = pgEnum("text_size", ["s", "m", "l"]);
export const paletteEnum = pgEnum("palette", ["neutral", "protanopia", "deuteranopia", "tritanopia"]);
export const visionEnum = pgEnum("vision", ["none", "low-vision", "blind"]);
export const hearingEnum = pgEnum("hearing", ["none", "hard-of-hearing", "deaf"]);
export const motorEnum = pgEnum("motor", ["none", "limited-mobility"]);
export const cognitiveEnum = pgEnum("cognitive", ["none", "simplified-language", "focus-support"]);
export const simplificationEnum = pgEnum("simplification_level", ["standard", "simple", "very-simple"]);

/**
 * Columns match Better Auth's default PostgreSQL schema so its Drizzle adapter can be
 * wired in issue #14 without another migration.
 */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Reading comfort preferences plus the non-clinical profile sent to the assistant. */
export const accessibilityProfiles = pgTable("accessibility_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  textSize: textSizeEnum("text_size").notNull().default("m"),
  contrast: boolean("contrast").notNull().default(false),
  reduceMotion: boolean("reduce_motion").notNull().default(false),
  dyslexiaFont: boolean("dyslexia_font").notNull().default(false),
  palette: paletteEnum("palette").notNull().default("neutral"),
  vision: visionEnum("vision").notNull().default("none"),
  hearing: hearingEnum("hearing").notNull().default("none"),
  motor: motorEnum("motor").notNull().default("none"),
  cognitive: cognitiveEnum("cognitive").notNull().default("none"),
  locale: localeEnum("locale").notNull().default("fr"),
  simplificationLevel: simplificationEnum("simplification_level").notNull().default("standard"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/**
 * One row per learner: the user id is the primary key, so duplicate rows are rejected.
 * Lesson status is derived from `completedLessonIds` (packages/atlas/src/progression.ts),
 * never stored.
 */
export const atlasProgress = pgTable(
  "atlas_progress",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    xp: integer("xp").notNull().default(0),
    level: integer("level").notNull().default(1),
    streakCurrent: integer("streak_current").notNull().default(0),
    streakLongest: integer("streak_longest").notNull().default(0),
    lastCompletedDate: date("last_completed_date"),
    completedLessonIds: jsonb("completed_lesson_ids")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    mastery: jsonb("mastery")
      .$type<Record<string, number>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    reviewQueue: jsonb("review_queue")
      .$type<AtlasReviewItem[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check("atlas_progress_xp_non_negative", sql`${table.xp} >= 0`),
    check("atlas_progress_level_positive", sql`${table.level} >= 1`),
    check("atlas_progress_streak_order", sql`${table.streakLongest} >= ${table.streakCurrent}`),
  ],
);

/**
 * Product events only. Intentionally no user id, ip address or free text, so the table
 * holds no direct identifier even before the anonymisation step of issue #16.
 */
export const telemetryLogs = pgTable(
  "telemetry_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: text("name").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    props: jsonb("props").$type<Record<string, string | number | boolean>>(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("telemetry_logs_occurred_at_idx").on(table.occurredAt),
    index("telemetry_logs_name_occurred_at_idx").on(table.name, table.occurredAt),
  ],
);
