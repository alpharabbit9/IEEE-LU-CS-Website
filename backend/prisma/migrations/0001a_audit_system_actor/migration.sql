-- Phase 03 (ADR 0005 §4): an audit row may record a system operation with no human actor, such as
-- the first Super Admin bootstrap. NULL actor = system operation; after_data.source names it.
-- Generated with `prisma migrate diff --from-schema <0001 schema> --to-schema prisma/schema.prisma`.

-- AlterTable
ALTER TABLE "audit_logs" ALTER COLUMN "actor_user_id" DROP NOT NULL;
