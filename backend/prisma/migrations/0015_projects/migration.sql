-- Phase 35: projects (schema.md §11), their tech stack as shared tags (NC-20) and the project an
-- achievement belongs to (schema.md §12.2; ADR 0033).

CREATE TABLE "project_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "project_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "projects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "category_id" UUID NOT NULL,
    "cover_url" TEXT,
    "repo_url" TEXT,
    "demo_url" TEXT,
    "started_at" DATE,
    "completed_at" DATE,
    "status" TEXT NOT NULL,
    "created_by" UUID NOT NULL,
    "reviewed_by" UUID,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL,
    "member_id" UUID,
    "external_name" TEXT,
    "role" TEXT,
    "display_order" INTEGER NOT NULL,

    CONSTRAINT "project_members_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_tags" (
    "project_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "project_tags_pkey" PRIMARY KEY ("project_id","tag_id")
);

ALTER TABLE "achievements" ADD COLUMN "project_id" UUID;

CREATE UNIQUE INDEX "project_categories_slug_key" ON "project_categories"("slug");

CREATE UNIQUE INDEX "projects_slug_key" ON "projects"("slug");

CREATE INDEX "projects_category_id_idx" ON "projects"("category_id");

CREATE INDEX "projects_status_published_at_idx" ON "projects"("status", "published_at" DESC);

CREATE INDEX "project_members_member_id_idx" ON "project_members"("member_id");

CREATE UNIQUE INDEX "project_members_project_id_member_id_key" ON "project_members"("project_id", "member_id");

CREATE UNIQUE INDEX "project_members_project_id_display_order_key" ON "project_members"("project_id", "display_order");

CREATE INDEX "project_tags_tag_id_idx" ON "project_tags"("tag_id");

CREATE INDEX "achievements_project_id_idx" ON "achievements"("project_id");

ALTER TABLE "achievements" ADD CONSTRAINT "achievements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "projects" ADD CONSTRAINT "projects_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "project_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_members" ADD CONSTRAINT "project_members_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "project_tags" ADD CONSTRAINT "project_tags_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_tags" ADD CONSTRAINT "project_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- What Prisma cannot express.
ALTER TABLE "projects" ADD CONSTRAINT "projects_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'RETURNED', 'REJECTED', 'ARCHIVED'));
ALTER TABLE "projects" ADD CONSTRAINT "projects_published_check" CHECK ("status" <> 'APPROVED' OR "published_at" IS NOT NULL);
ALTER TABLE "projects" ADD CONSTRAINT "projects_dates_check" CHECK ("completed_at" >= "started_at");
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_person_check" CHECK (("member_id" IS NULL) <> ("external_name" IS NULL));
