-- Phase 33: member posts and tags (schema.md §14; ADR 0032).

CREATE TABLE "post_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "post_types_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "posts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "author_member_id" UUID NOT NULL,
    "type_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "cover_url" TEXT,
    "body" TEXT NOT NULL,
    "reading_time_minutes" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "submitted_at" TIMESTAMPTZ(6),
    "reviewed_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "reviewed_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tags" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "post_tags" (
    "post_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "post_tags_pkey" PRIMARY KEY ("post_id","tag_id")
);

CREATE UNIQUE INDEX "post_types_code_key" ON "post_types"("code");

CREATE UNIQUE INDEX "posts_slug_key" ON "posts"("slug");

CREATE INDEX "posts_author_member_id_idx" ON "posts"("author_member_id");

CREATE INDEX "posts_type_id_idx" ON "posts"("type_id");

CREATE INDEX "posts_status_published_at_idx" ON "posts"("status", "published_at" DESC);

CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");

CREATE INDEX "post_tags_tag_id_idx" ON "post_tags"("tag_id");

ALTER TABLE "posts" ADD CONSTRAINT "posts_author_member_id_fkey" FOREIGN KEY ("author_member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "posts" ADD CONSTRAINT "posts_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "post_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "post_tags" ADD CONSTRAINT "post_tags_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "post_tags" ADD CONSTRAINT "post_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- What Prisma cannot express.
ALTER TABLE "posts" ADD CONSTRAINT "posts_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'RETURNED', 'REJECTED', 'ARCHIVED'));
ALTER TABLE "posts" ADD CONSTRAINT "posts_reading_time_check" CHECK ("reading_time_minutes" >= 1);
ALTER TABLE "posts" ADD CONSTRAINT "posts_published_check" CHECK ("status" <> 'APPROVED' OR "published_at" IS NOT NULL);
