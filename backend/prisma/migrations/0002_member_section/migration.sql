-- Phase 04 (ADR 0006 §5): the sign-up form records the member's class section.
ALTER TABLE "members" ADD COLUMN "section" TEXT;
