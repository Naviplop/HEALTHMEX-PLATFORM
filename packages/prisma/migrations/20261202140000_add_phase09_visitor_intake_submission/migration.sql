-- Migration: Add visitor/session support to IntakeSubmission for anonymous clinical safety evaluation
-- Additive migration — no existing tables or columns are modified or dropped (only column nullability relaxed)

-- ============================================================
-- Make IntakeSubmission.patientId nullable (was required)
-- ============================================================
ALTER TABLE "IntakeSubmission" ALTER COLUMN "patientId" DROP NOT NULL;

-- ============================================================
-- Add visitorSessionId to IntakeSubmission
-- ============================================================
ALTER TABLE "IntakeSubmission" ADD COLUMN "visitorSessionId" UUID;

ALTER TABLE "IntakeSubmission"
  ADD CONSTRAINT "IntakeSubmission_visitorSessionId_fkey"
  FOREIGN KEY ("visitorSessionId") REFERENCES "VisitorSession"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "IntakeSubmission_visitorSessionId_idx" ON "IntakeSubmission"("visitorSessionId");

-- ============================================================
-- Add conversationId to IntakeSubmission
-- ============================================================
ALTER TABLE "IntakeSubmission" ADD COLUMN "conversationId" UUID;

ALTER TABLE "IntakeSubmission"
  ADD CONSTRAINT "IntakeSubmission_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "IntakeSubmission_conversationId_idx" ON "IntakeSubmission"("conversationId");
