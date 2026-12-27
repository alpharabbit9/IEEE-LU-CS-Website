-- Phase 39: history timeline (schema.md §20; ADR 0036).

CREATE TABLE "history_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "description" TEXT,
    "entry_date" DATE NOT NULL,
    "year" INTEGER NOT NULL,
    "image_url" TEXT,
    "event_id" UUID,
    "project_id" UUID,
    "achievement_id" UUID,
    "publication_id" UUID,
    "session_id" UUID,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "history_entries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "history_entries_entry_date_display_order_idx" ON "history_entries"("entry_date", "display_order");
CREATE INDEX "history_entries_event_id_idx" ON "history_entries"("event_id");
CREATE INDEX "history_entries_project_id_idx" ON "history_entries"("project_id");
CREATE INDEX "history_entries_achievement_id_idx" ON "history_entries"("achievement_id");
CREATE INDEX "history_entries_publication_id_idx" ON "history_entries"("publication_id");
CREATE INDEX "history_entries_session_id_idx" ON "history_entries"("session_id");

ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- What Prisma cannot express: the year is that of the date, always.
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_year_check" CHECK ("year" = EXTRACT(YEAR FROM "entry_date"));
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_order_check" CHECK ("display_order" >= 0);
