CREATE TABLE "transformation_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"system_prompt" text NOT NULL,
	"output_kind" text NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transformations" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"project_id" text,
	"template_id" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"title" text NOT NULL,
	"output_kind" text NOT NULL,
	"source_kind" text NOT NULL,
	"source_url" text,
	"source_text" text DEFAULT '' NOT NULL,
	"source_ref_id" text,
	"source_meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"output" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"error_message" text,
	"public_slug" text,
	"visibility" "visibility_kind" DEFAULT 'private' NOT NULL,
	"published_at" timestamp with time zone,
	"last_published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "transformations_public_slug_unique" UNIQUE("public_slug")
);
--> statement-breakpoint
ALTER TABLE "transformation_templates" ADD CONSTRAINT "transformation_templates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transformations" ADD CONSTRAINT "transformations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transformations" ADD CONSTRAINT "transformations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transformations" ADD CONSTRAINT "transformations_template_id_transformation_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."transformation_templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transformations" ADD CONSTRAINT "transformations_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transformation_templates_workspace_id_idx" ON "transformation_templates" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "transformations_workspace_id_idx" ON "transformations" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "transformations_project_id_idx" ON "transformations" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "transformations_template_id_idx" ON "transformations" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "transformations_created_by_user_id_idx" ON "transformations" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "transformations_public_slug_idx" ON "transformations" USING btree ("public_slug");