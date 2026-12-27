-- Phase 28: achievements, the shared review workflow and in-app notifications
-- (schema.md §12, §15, §22; ADR 0028).

CREATE TABLE "achievement_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "achievement_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "achievements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "category_id" UUID NOT NULL,
    "rank" TEXT,
    "issuer" TEXT,
    "event_name" TEXT,
    "achievement_date" DATE NOT NULL,
    "description" TEXT,
    "proof_url" TEXT,
    "proof_file_path" TEXT,
    "status" TEXT NOT NULL,
    "reviewed_by" UUID,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "submissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "content_type" TEXT NOT NULL,
    "content_id" UUID NOT NULL,
    "author_member_id" UUID NOT NULL,
    "status" TEXT NOT NULL,
    "submitted_at" TIMESTAMPTZ(6),
    "reviewed_at" TIMESTAMPTZ(6),
    "reviewed_by" UUID,
    "feedback" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "submission_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "submission_id" UUID NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "changed_by" UUID NOT NULL,
    "feedback" TEXT,
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_status_history_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "achievement_categories_slug_key" ON "achievement_categories"("slug");

CREATE INDEX "achievements_member_id_idx" ON "achievements"("member_id");

CREATE INDEX "achievements_category_id_idx" ON "achievements"("category_id");

CREATE INDEX "achievements_status_achievement_date_idx" ON "achievements"("status", "achievement_date" DESC);

CREATE INDEX "submissions_author_member_id_idx" ON "submissions"("author_member_id");

CREATE INDEX "submissions_status_submitted_at_idx" ON "submissions"("status", "submitted_at");

CREATE UNIQUE INDEX "submissions_content_type_content_id_key" ON "submissions"("content_type", "content_id");

CREATE INDEX "submission_status_history_submission_id_changed_at_idx" ON "submission_status_history"("submission_id", "changed_at");

CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at" DESC);

ALTER TABLE "achievements" ADD CONSTRAINT "achievements_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "achievements" ADD CONSTRAINT "achievements_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "achievement_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "submissions" ADD CONSTRAINT "submissions_author_member_id_fkey" FOREIGN KEY ("author_member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "submission_status_history" ADD CONSTRAINT "submission_status_history_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- What Prisma cannot express: the closed list of states, and feedback wherever it is required (SUB-02).
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'RETURNED', 'REJECTED', 'ARCHIVED'));
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_feedback_check" CHECK ("status" NOT IN ('RETURNED', 'REJECTED') OR "feedback" IS NOT NULL);
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'RETURNED', 'REJECTED', 'ARCHIVED'));
