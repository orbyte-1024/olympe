import type { AtlasReviewItem } from "@olympe/contracts";
import { sql } from "drizzle-orm";
import {
  bigserial,
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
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
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Better Auth sessions: one row per device, deleted with its user. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

/** One row per sign-in method: Google, password, email OTP or a passkey link. */
export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

/** Short-lived values: email OTP codes and OAuth state. */
export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

/** WebAuthn credentials registered by the passkey plugin. */
export const passkeys = pgTable(
  "passkeys",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    aaguid: text("aaguid"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("passkeys_user_id_idx").on(table.userId),
    index("passkeys_credential_id_idx").on(table.credentialID),
  ],
);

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
    /** Bumped on every sync that changes the row: the `serverVersion` of the sync contract. */
    version: integer("version").notNull().default(0),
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
 * Atlas sync events already processed, for idempotency: a replayed event id gets the same
 * answer and is never applied twice. Only ids, type and outcome: no answers are stored.
 */
export const atlasProgressEvents = pgTable(
  "atlas_progress_events",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").notNull(),
    type: text("type").notNull(),
    /** Null when the event was applied; the rejection code otherwise. */
    rejectedCode: text("rejected_code"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.eventId] })],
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

/** Better Auth rate-limit counters, one row per key. */
export const rateLimits = pgTable("rateLimits", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()::text`),
  key: text("key").notNull(),
  count: integer("count").notNull().default(0),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
