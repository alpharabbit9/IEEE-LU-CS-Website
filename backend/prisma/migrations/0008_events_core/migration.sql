-- Events, their categories, speakers and partners (schema.md §10, §19; plan.md Phase 20, ADR 0021).
CREATE TABLE "event_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "event_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "description" TEXT,
    "category_id" UUID NOT NULL,
    "banner_url" TEXT,
    "start_at" TIMESTAMPTZ(6) NOT NULL,
    "end_at" TIMESTAMPTZ(6) NOT NULL,
    "venue" TEXT,
    "is_online" BOOLEAN NOT NULL DEFAULT false,
    "online_url" TEXT,
    "capacity" INTEGER,
    "registration_enabled" BOOLEAN NOT NULL DEFAULT false,
    "registration_open_at" TIMESTAMPTZ(6),
    "registration_close_at" TIMESTAMPTZ(6),
    "show_participants" BOOLEAN NOT NULL DEFAULT false,
    "report_content" TEXT,
    "report_file_url" TEXT,
    "published_at" TIMESTAMPTZ(6),
    "created_by" UUID NOT NULL,
    "updated_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "events_dates_check" CHECK ("end_at" >= "start_at"),
    CONSTRAINT "events_capacity_check" CHECK ("capacity" >= 0),
    CONSTRAINT "events_registration_dates_check" CHECK ("registration_close_at" >= "registration_open_at")
);

CREATE TABLE "event_speakers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "member_id" UUID,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "photo_url" TEXT,
    "profile_url" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_speakers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_partners" (
    "event_id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,

    CONSTRAINT "event_partners_pkey" PRIMARY KEY ("event_id","partner_id")
);

CREATE UNIQUE INDEX "event_categories_slug_key" ON "event_categories"("slug");
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_category_id_idx" ON "events"("category_id");
CREATE INDEX "events_start_at_idx" ON "events"("start_at");
CREATE INDEX "events_end_at_idx" ON "events"("end_at");
CREATE INDEX "events_created_at_idx" ON "events"("created_at");
CREATE INDEX "event_speakers_event_id_display_order_idx" ON "event_speakers"("event_id", "display_order");
CREATE INDEX "event_speakers_member_id_idx" ON "event_speakers"("member_id");
CREATE INDEX "event_partners_partner_id_idx" ON "event_partners"("partner_id");

ALTER TABLE "events" ADD CONSTRAINT "events_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "event_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_speakers" ADD CONSTRAINT "event_speakers_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_speakers" ADD CONSTRAINT "event_speakers_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_partners" ADD CONSTRAINT "event_partners_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_partners" ADD CONSTRAINT "event_partners_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
