-- Phase 37: gallery (schema.md §17; ADR 0035).

CREATE TYPE "gallery_item_type" AS ENUM ('IMAGE', 'VIDEO_EMBED');

CREATE TABLE "gallery_albums" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "year" INTEGER NOT NULL,
    "event_id" UUID,
    "cover_url" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "gallery_albums_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gallery_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "album_id" UUID NOT NULL,
    "type" "gallery_item_type" NOT NULL,
    "storage_path" TEXT,
    "url" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "caption" TEXT,
    "alt_text" TEXT,
    "taken_at" DATE,
    "display_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "gallery_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "gallery_albums_slug_key" ON "gallery_albums"("slug");

CREATE INDEX "gallery_albums_event_id_idx" ON "gallery_albums"("event_id");

CREATE INDEX "gallery_albums_year_created_at_idx" ON "gallery_albums"("year" DESC, "created_at" DESC);

CREATE INDEX "gallery_items_album_id_display_order_idx" ON "gallery_items"("album_id", "display_order");

ALTER TABLE "gallery_albums" ADD CONSTRAINT "gallery_albums_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "gallery_items" ADD CONSTRAINT "gallery_items_album_id_fkey" FOREIGN KEY ("album_id") REFERENCES "gallery_albums"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- What Prisma cannot express.
CREATE UNIQUE INDEX "gallery_albums_live_event_key" ON "gallery_albums"("event_id") WHERE "deleted_at" IS NULL;
ALTER TABLE "gallery_albums" ADD CONSTRAINT "gallery_albums_year_check" CHECK ("year" BETWEEN 1950 AND 2100);
ALTER TABLE "gallery_items" ADD CONSTRAINT "gallery_items_order_check" CHECK ("display_order" >= 0);
ALTER TABLE "gallery_items" ADD CONSTRAINT "gallery_items_image_check" CHECK ("type" <> 'IMAGE' OR ("storage_path" IS NOT NULL AND "width" > 0 AND "height" > 0));
