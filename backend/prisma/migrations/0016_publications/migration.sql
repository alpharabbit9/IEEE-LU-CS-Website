-- Phase 36: publications (schema.md §13; ADR 0034).

CREATE TABLE "publication_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "publication_types_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "publications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "abstract" TEXT NOT NULL,
    "publication_type_id" UUID NOT NULL,
    "venue" TEXT NOT NULL,
    "publication_date" DATE NOT NULL,
    "doi" TEXT,
    "xplore_url" TEXT,
    "pdf_url" TEXT,
    "pdf_redistribution_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL,
    "created_by" UUID NOT NULL,
    "reviewed_by" UUID,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "publications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "publication_authors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "publication_id" UUID NOT NULL,
    "member_id" UUID,
    "external_name" TEXT,
    "author_order" INTEGER NOT NULL,

    CONSTRAINT "publication_authors_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "publication_types_code_key" ON "publication_types"("code");

CREATE UNIQUE INDEX "publications_slug_key" ON "publications"("slug");

CREATE INDEX "publications_publication_type_id_idx" ON "publications"("publication_type_id");

CREATE INDEX "publications_status_publication_date_idx" ON "publications"("status", "publication_date" DESC);

CREATE INDEX "publication_authors_member_id_idx" ON "publication_authors"("member_id");

CREATE UNIQUE INDEX "publication_authors_publication_id_member_id_key" ON "publication_authors"("publication_id", "member_id");

CREATE UNIQUE INDEX "publication_authors_publication_id_author_order_key" ON "publication_authors"("publication_id", "author_order");

ALTER TABLE "publications" ADD CONSTRAINT "publications_publication_type_id_fkey" FOREIGN KEY ("publication_type_id") REFERENCES "publication_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "publication_authors" ADD CONSTRAINT "publication_authors_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "publication_authors" ADD CONSTRAINT "publication_authors_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- What Prisma cannot express.
ALTER TABLE "publications" ADD CONSTRAINT "publications_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'RETURNED', 'REJECTED', 'ARCHIVED'));
ALTER TABLE "publications" ADD CONSTRAINT "publications_published_check" CHECK ("status" <> 'APPROVED' OR "published_at" IS NOT NULL);
ALTER TABLE "publications" ADD CONSTRAINT "publications_pdf_check" CHECK ("pdf_url" IS NOT NULL OR NOT "pdf_redistribution_confirmed");
ALTER TABLE "publication_authors" ADD CONSTRAINT "publication_authors_person_check" CHECK (("member_id" IS NULL) <> ("external_name" IS NULL));
ALTER TABLE "publication_authors" ADD CONSTRAINT "publication_authors_order_check" CHECK ("author_order" > 0);
