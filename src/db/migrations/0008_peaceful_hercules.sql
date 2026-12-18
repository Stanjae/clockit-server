ALTER TABLE "organizations" ADD COLUMN "logo" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "organization_type" text NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "industry" text NOT NULL;