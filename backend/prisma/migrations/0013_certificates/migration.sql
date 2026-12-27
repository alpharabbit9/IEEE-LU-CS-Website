CREATE TABLE "certificates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "certificate_type" TEXT NOT NULL,
    "event_id" UUID,
    "achievement_id" UUID,
    "participation_id" UUID,
    "issue_date" DATE NOT NULL,
    "issued_by" UUID NOT NULL,
    "verification_code" TEXT NOT NULL,
    "file_path" TEXT,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by" UUID,
    "revocation_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "certificates_verification_code_key" ON "certificates"("verification_code");

CREATE INDEX "certificates_member_id_idx" ON "certificates"("member_id");

CREATE INDEX "certificates_event_id_idx" ON "certificates"("event_id");

CREATE INDEX "certificates_achievement_id_idx" ON "certificates"("achievement_id");

CREATE INDEX "certificates_participation_id_idx" ON "certificates"("participation_id");

CREATE INDEX "certificates_created_at_id_idx" ON "certificates"("created_at" DESC, "id" DESC);

ALTER TABLE "certificates" ADD CONSTRAINT "certificates_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "certificates" ADD CONSTRAINT "certificates_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "certificates" ADD CONSTRAINT "certificates_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "certificates" ADD CONSTRAINT "certificates_participation_id_fkey" FOREIGN KEY ("participation_id") REFERENCES "event_participations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "certificates" ADD CONSTRAINT "certificates_type_check" CHECK ("certificate_type" IN ('PARTICIPATION', 'VOLUNTEER', 'ORGANIZER', 'SPEAKER', 'ACHIEVEMENT', 'APPRECIATION'));
-- Issued for exactly one thing (CER-01); a participation always names its event.
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_source_check" CHECK (
    ("participation_id" IS NOT NULL AND "event_id" IS NOT NULL AND "achievement_id" IS NULL)
    OR ("achievement_id" IS NOT NULL AND "participation_id" IS NULL AND "event_id" IS NULL)
);
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_revocation_check" CHECK (
    ("revoked_at" IS NULL) = ("revoked_by" IS NULL) AND ("revoked_at" IS NULL) = ("revocation_reason" IS NULL)
);
-- One valid certificate per source. A revoked one makes room for a new one.
CREATE UNIQUE INDEX "certificates_participation_key" ON "certificates"("participation_id") WHERE "revoked_at" IS NULL;
CREATE UNIQUE INDEX "certificates_achievement_key" ON "certificates"("achievement_id") WHERE "revoked_at" IS NULL;
