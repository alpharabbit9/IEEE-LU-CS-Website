-- Phase 24: who really took part, and how (schema.md §10.5–10.6, ADR 0025).

CREATE TABLE "event_participation_roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "event_participation_roles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_participations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "member_id" UUID,
    "external_name" TEXT,
    "external_email" TEXT,
    "role_id" UUID NOT NULL,
    "confirmed_by" UUID NOT NULL,
    "confirmed_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "event_participations_pkey" PRIMARY KEY ("id"),
    -- A member or a named external person, never both and never neither.
    CONSTRAINT "event_participations_person_check" CHECK (
        ("member_id" IS NOT NULL AND "external_name" IS NULL AND "external_email" IS NULL)
        OR ("member_id" IS NULL AND "external_name" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "event_participation_roles_code_key" ON "event_participation_roles"("code");
CREATE INDEX "event_participations_event_id_idx" ON "event_participations"("event_id");
CREATE INDEX "event_participations_member_id_idx" ON "event_participations"("member_id");
CREATE INDEX "event_participations_role_id_idx" ON "event_participations"("role_id");

-- Prisma cannot express these: one live record per event, person and role.
CREATE UNIQUE INDEX "event_participations_member_role_key" ON "event_participations"("event_id", "member_id", "role_id") WHERE "member_id" IS NOT NULL AND "deleted_at" IS NULL;
CREATE UNIQUE INDEX "event_participations_external_role_key" ON "event_participations"("event_id", lower("external_email"), "role_id") WHERE "external_email" IS NOT NULL AND "deleted_at" IS NULL;

ALTER TABLE "event_participations" ADD CONSTRAINT "event_participations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_participations" ADD CONSTRAINT "event_participations_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_participations" ADD CONSTRAINT "event_participations_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "event_participation_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
