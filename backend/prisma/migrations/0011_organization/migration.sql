-- Phase 25: sessions, teams, position titles and positions (schema.md §9, ADR 0026).

CREATE TABLE "sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "start_year" INTEGER NOT NULL,
    "end_year" INTEGER NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "sessions_dates_check" CHECK ("end_date" >= "start_date")
);

CREATE TABLE "teams" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "position_titles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL,
    "level" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "position_titles_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "position_titles_level_check" CHECK ("level" >= 1)
);

CREATE TABLE "positions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "position_title_id" UUID NOT NULL,
    "team_id" UUID,
    "session_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "description" TEXT,
    "responsibilities" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "positions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "positions_dates_check" CHECK ("end_date" IS NULL OR "end_date" >= "start_date")
);

CREATE UNIQUE INDEX "sessions_name_key" ON "sessions"("name");
CREATE UNIQUE INDEX "teams_slug_key" ON "teams"("slug");
CREATE UNIQUE INDEX "position_titles_slug_key" ON "position_titles"("slug");
CREATE INDEX "positions_member_id_idx" ON "positions"("member_id");
CREATE INDEX "positions_session_id_idx" ON "positions"("session_id");
CREATE INDEX "positions_position_title_id_idx" ON "positions"("position_title_id");
CREATE INDEX "positions_team_id_idx" ON "positions"("team_id");

-- Prisma cannot express these: one current session, and nobody holds the same position twice at once.
CREATE UNIQUE INDEX "sessions_one_current_key" ON "sessions"("is_current") WHERE "is_current";
CREATE UNIQUE INDEX "positions_open_key" ON "positions"("member_id", "position_title_id", "session_id", coalesce("team_id", '00000000-0000-0000-0000-000000000000'::uuid)) WHERE "end_date" IS NULL;

ALTER TABLE "positions" ADD CONSTRAINT "positions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "positions" ADD CONSTRAINT "positions_position_title_id_fkey" FOREIGN KEY ("position_title_id") REFERENCES "position_titles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "positions" ADD CONSTRAINT "positions_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "positions" ADD CONSTRAINT "positions_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
