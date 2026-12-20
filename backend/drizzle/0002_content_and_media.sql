CREATE TABLE "content" (
	"module" text NOT NULL,
	"id" text NOT NULL,
	"draft" jsonb,
	"draft_status" text,
	"drafted_by" text[] DEFAULT '{}' NOT NULL,
	"note" text,
	"published" jsonb,
	"published_at" timestamp with time zone,
	"hidden" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "content_module_id_pk" PRIMARY KEY("module","id")
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"data" "bytea" NOT NULL,
	"uploaded_by" text,
	"created_at" timestamp with time zone NOT NULL
);
