-- Member links and typo-tolerant name search (schema.md §7.4, §29; plan.md Phase 17, ADR 0019).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE "member_link_type" AS ENUM ('GITHUB', 'LINKEDIN', 'PORTFOLIO', 'RESEARCHGATE', 'FACEBOOK', 'X', 'OTHER');

CREATE TABLE "member_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "type" "member_link_type" NOT NULL,
    "url" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "member_links_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_links_display_order_check" CHECK ("display_order" >= 0)
);

CREATE INDEX "member_links_member_id_idx" ON "member_links"("member_id");
CREATE INDEX "members_full_name_trgm_idx" ON "members" USING GIN ("full_name" gin_trgm_ops);

ALTER TABLE "member_links" ADD CONSTRAINT "member_links_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
