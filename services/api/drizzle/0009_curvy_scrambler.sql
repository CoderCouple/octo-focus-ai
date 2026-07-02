CREATE TABLE "composition_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"composition_id" text NOT NULL,
	"role" text NOT NULL,
	"content" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "compositions" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "composition_messages" ADD CONSTRAINT "composition_messages_composition_id_compositions_id_fk" FOREIGN KEY ("composition_id") REFERENCES "public"."compositions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compositions" ADD CONSTRAINT "compositions_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compositions" ADD CONSTRAINT "compositions_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "composition_messages_composition_id_created_at_idx" ON "composition_messages" USING btree ("composition_id","created_at");--> statement-breakpoint
CREATE INDEX "compositions_project_id_idx" ON "compositions" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "compositions_created_by_user_id_idx" ON "compositions" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "compositions_one_per_project_idx" ON "compositions" USING btree ("project_id") WHERE deleted_at IS NULL;