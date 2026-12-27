-- Phase 22: what the registration form of an event asks for, and who registered (schema.md §10.3–10.4, ADR 0024).

CREATE TYPE "event_registration_status" AS ENUM ('REGISTERED', 'CANCELLED');

CREATE TABLE "event_registration_fields" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "field_key" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL,
    "is_required" BOOLEAN NOT NULL,
    "display_order" INTEGER NOT NULL,

    CONSTRAINT "event_registration_fields_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "event_registration_fields_required_check" CHECK ("is_enabled" OR NOT "is_required")
);

CREATE TABLE "event_registrations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "member_id" UUID,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "student_id" TEXT,
    "department" TEXT,
    "batch" TEXT,
    "phone" TEXT,
    "status" "event_registration_status" NOT NULL DEFAULT 'REGISTERED',
    "registered_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "event_registration_fields_event_id_field_key_key" ON "event_registration_fields"("event_id", "field_key");
CREATE INDEX "event_registrations_event_id_registered_at_idx" ON "event_registrations"("event_id", "registered_at");
CREATE INDEX "event_registrations_member_id_idx" ON "event_registrations"("member_id");

-- Prisma cannot express these: a cancelled registration must not block a new one.
CREATE UNIQUE INDEX "event_registrations_event_email_key" ON "event_registrations"("event_id", lower("email")) WHERE "status" = 'REGISTERED';
CREATE UNIQUE INDEX "event_registrations_event_member_key" ON "event_registrations"("event_id", "member_id") WHERE "status" = 'REGISTERED';

ALTER TABLE "event_registration_fields" ADD CONSTRAINT "event_registration_fields_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
