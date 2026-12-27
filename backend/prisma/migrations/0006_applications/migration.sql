-- Phase 14 (schema.md §21, ADR 0016): applications to join the chapter.

-- CreateEnum
CREATE TYPE "application_status" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "batch" TEXT NOT NULL,
    "ieee_membership_number" TEXT,
    "interests" TEXT NOT NULL,
    "motivation" TEXT NOT NULL,
    "status" "application_status" NOT NULL DEFAULT 'SUBMITTED',
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" TEXT,
    "created_member_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "applications_reviewed_check" CHECK (("status" = 'SUBMITTED') = ("reviewed_at" IS NULL)),
    CONSTRAINT "applications_member_check" CHECK (("status" = 'APPROVED') = ("created_member_id" IS NOT NULL)),
    CONSTRAINT "applications_rejection_check" CHECK ("status" <> 'REJECTED' OR length(btrim("review_notes")) > 0)
);

-- CreateIndex
CREATE INDEX "applications_status_created_at_idx" ON "applications"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "applications_created_member_id_idx" ON "applications"("created_member_id");

-- One open application per address, even for two submissions at the same moment (ADR 0016 §2).
-- Emails are stored in lower case. Prisma cannot describe a partial index, so it lives only here.
CREATE UNIQUE INDEX "applications_open_email_key" ON "applications"("email") WHERE "status" IN ('SUBMITTED', 'UNDER_REVIEW');

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_created_member_id_fkey" FOREIGN KEY ("created_member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
