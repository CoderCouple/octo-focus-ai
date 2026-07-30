ALTER TABLE "pages" ADD COLUMN "upvote_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "pages" ADD COLUMN "downvote_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "page_highlights" ADD COLUMN "color" text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE "page_comments" ADD COLUMN "anchor_block_id" text;--> statement-breakpoint
ALTER TABLE "page_comments" ADD COLUMN "anchor_start_offset" integer;--> statement-breakpoint
ALTER TABLE "page_comments" ADD COLUMN "anchor_end_offset" integer;--> statement-breakpoint
ALTER TABLE "page_comments" ADD COLUMN "anchor_quote" text;