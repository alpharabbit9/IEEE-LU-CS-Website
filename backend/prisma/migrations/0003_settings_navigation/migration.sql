-- Phase 08 (schema.md §24–25, ADR 0010): site settings and navigation items.

-- CreateEnum
CREATE TYPE "navigation_location" AS ENUM ('HEADER', 'FOOTER');

-- CreateTable
CREATE TABLE "site_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "navigation_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "location" "navigation_location" NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "parent_id" UUID,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "required_permission" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "navigation_items_pkey" PRIMARY KEY ("id"),
    -- A link under a heading must go somewhere; only a top-level heading may have no URL (NC-14).
    CONSTRAINT "navigation_items_child_url_check" CHECK ("parent_id" IS NULL OR "url" IS NOT NULL),
    CONSTRAINT "navigation_items_not_own_parent_check" CHECK ("parent_id" IS NULL OR "parent_id" <> "id"),
    CONSTRAINT "navigation_items_display_order_check" CHECK ("display_order" >= 0),
    CONSTRAINT "navigation_items_label_check" CHECK (length(btrim("label")) > 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "site_settings_key_key" ON "site_settings"("key");

-- CreateIndex
CREATE INDEX "navigation_items_location_parent_id_display_order_idx" ON "navigation_items"("location", "parent_id", "display_order");

-- CreateIndex
CREATE INDEX "navigation_items_parent_id_idx" ON "navigation_items"("parent_id");

-- AddForeignKey
ALTER TABLE "navigation_items" ADD CONSTRAINT "navigation_items_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "navigation_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
