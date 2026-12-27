-- Phase 11 (schema.md §18, ADR 0013): partners (sponsors and collaborations).

-- CreateEnum
CREATE TYPE "partner_type" AS ENUM ('INDUSTRY', 'COMMUNITY', 'ACADEMIC', 'TECHNICAL');

-- CreateTable
CREATE TABLE "partners" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "partner_type" NOT NULL,
    "logo_url" TEXT,
    "website" TEXT,
    "description" TEXT,
    "start_date" DATE,
    "end_date" DATE,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "partners_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "partners_dates_check" CHECK ("end_date" >= "start_date"),
    CONSTRAINT "partners_display_order_check" CHECK ("display_order" >= 0),
    CONSTRAINT "partners_name_check" CHECK (length(btrim("name")) > 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "partners_slug_key" ON "partners"("slug");

-- CreateIndex
CREATE INDEX "partners_type_display_order_idx" ON "partners"("type", "display_order");
