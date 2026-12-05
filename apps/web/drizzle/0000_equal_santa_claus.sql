CREATE TYPE "public"."cognitive" AS ENUM('none', 'simplified-language', 'focus-support');--> statement-breakpoint
CREATE TYPE "public"."hearing" AS ENUM('none', 'hard-of-hearing', 'deaf');--> statement-breakpoint
CREATE TYPE "public"."locale" AS ENUM('fr', 'mg', 'en');--> statement-breakpoint
CREATE TYPE "public"."motor" AS ENUM('none', 'limited-mobility');--> statement-breakpoint
CREATE TYPE "public"."palette" AS ENUM('neutral', 'protanopia', 'deuteranopia', 'tritanopia');--> statement-breakpoint
CREATE TYPE "public"."simplification_level" AS ENUM('standard', 'simple', 'very-simple');--> statement-breakpoint
CREATE TYPE "public"."text_size" AS ENUM('s', 'm', 'l');--> statement-breakpoint
CREATE TYPE "public"."vision" AS ENUM('none', 'low-vision', 'blind');--> statement-breakpoint
CREATE TABLE "accessibility_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"text_size" text_size DEFAULT 'm' NOT NULL,
	"contrast" boolean DEFAULT false NOT NULL,
	"reduce_motion" boolean DEFAULT false NOT NULL,
	"dyslexia_font" boolean DEFAULT false NOT NULL,
	"palette" "palette" DEFAULT 'neutral' NOT NULL,
	"vision" "vision" DEFAULT 'none' NOT NULL,
	"hearing" "hearing" DEFAULT 'none' NOT NULL,
	"motor" "motor" DEFAULT 'none' NOT NULL,
	"cognitive" "cognitive" DEFAULT 'none' NOT NULL,
	"locale" "locale" DEFAULT 'fr' NOT NULL,
	"simplification_level" "simplification_level" DEFAULT 'standard' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "atlas_progress" (
	"user_id" text PRIMARY KEY NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"streak_current" integer DEFAULT 0 NOT NULL,
	"streak_longest" integer DEFAULT 0 NOT NULL,
	"last_completed_date" date,
	"completed_lesson_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"mastery" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"review_queue" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "atlas_progress_xp_non_negative" CHECK ("atlas_progress"."xp" >= 0),
	CONSTRAINT "atlas_progress_level_positive" CHECK ("atlas_progress"."level" >= 1),
	CONSTRAINT "atlas_progress_streak_order" CHECK ("atlas_progress"."streak_longest" >= "atlas_progress"."streak_current")
);
--> statement-breakpoint
CREATE TABLE "telemetry_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"props" jsonb,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "accessibility_profiles" ADD CONSTRAINT "accessibility_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "atlas_progress" ADD CONSTRAINT "atlas_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "telemetry_logs_occurred_at_idx" ON "telemetry_logs" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "telemetry_logs_name_occurred_at_idx" ON "telemetry_logs" USING btree ("name","occurred_at");