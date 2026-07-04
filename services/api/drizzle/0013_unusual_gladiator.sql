CREATE TYPE "public"."transcription_status" AS ENUM('idle', 'pending', 'done', 'failed');--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "transcription_status" "transcription_status" DEFAULT 'idle' NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "transcription_provider" text;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "transcription_error" text;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "transcription_finished_at" timestamp with time zone;