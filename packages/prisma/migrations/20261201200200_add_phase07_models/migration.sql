-- Migration: Add PHASE 07 models (Privacy, Consent, Clinical Safety)
-- Additive migration — no existing tables or columns are modified or dropped

-- ============================================================
-- ConsentRecord (module D: Privacy & Consent Management)
-- ============================================================
CREATE TYPE "ConsentType" AS ENUM ('CITAS_CONTACTO', 'DATOS_PERSONALES', 'ACCESO_CLINICO', 'CONSENTIMIENTO_INFORMADO');

CREATE TABLE "ConsentRecord" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "patientId" UUID NOT NULL,
  "representativeId" UUID,
  "userId" UUID,
  "type" "ConsentType" NOT NULL,
  "version" TEXT NOT NULL,
  "granted" BOOLEAN NOT NULL,
  "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "withdrawnAt" TIMESTAMP(3),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ConsentRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ConsentRecord_representativeId_fkey" FOREIGN KEY ("representativeId") REFERENCES "PatientRepresentative"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "ConsentRecord_patientId_idx" ON "ConsentRecord"("patientId");
CREATE INDEX "ConsentRecord_type_idx" ON "ConsentRecord"("type");
CREATE INDEX "ConsentRecord_granted_idx" ON "ConsentRecord"("granted");
CREATE INDEX "ConsentRecord_createdAt_idx" ON "ConsentRecord"("createdAt");

-- ============================================================
-- ServiceCapability (module E: Clinical Safety)
-- ============================================================
CREATE TABLE "ServiceCapability" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clinicId" UUID NOT NULL,
  "branchId" UUID,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ServiceCapability_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ServiceCapability_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ServiceCapability_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "ServiceCapability_clinicId_idx" ON "ServiceCapability"("clinicId");
CREATE INDEX "ServiceCapability_branchId_idx" ON "ServiceCapability"("branchId");
CREATE INDEX "ServiceCapability_isActive_idx" ON "ServiceCapability"("isActive");

-- ============================================================
-- IntakeSubmission / IntakeResponse (module F: Appointment Intake — schema only)
-- ============================================================
CREATE TYPE "IntakeStatus" AS ENUM ('PENDING', 'ASSESSED', 'REVIEWED', 'REFERRED');

CREATE TABLE "IntakeSubmission" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "patientId" UUID NOT NULL,
  "clinicId" UUID,
  "branchId" UUID,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" "IntakeStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "IntakeSubmission_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "IntakeSubmission_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "IntakeSubmission_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "IntakeSubmission_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "IntakeSubmission_patientId_idx" ON "IntakeSubmission"("patientId");
CREATE INDEX "IntakeSubmission_clinicId_idx" ON "IntakeSubmission"("clinicId");
CREATE INDEX "IntakeSubmission_branchId_idx" ON "IntakeSubmission"("branchId");
CREATE INDEX "IntakeSubmission_status_idx" ON "IntakeSubmission"("status");
CREATE INDEX "IntakeSubmission_createdAt_idx" ON "IntakeSubmission"("createdAt");

CREATE TABLE "IntakeResponse" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "submissionId" UUID NOT NULL,
  "questionId" TEXT NOT NULL,
  "answer" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "IntakeResponse_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "IntakeResponse_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "IntakeSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "IntakeResponse_submissionId_idx" ON "IntakeResponse"("submissionId");
CREATE INDEX "IntakeResponse_questionId_idx" ON "IntakeResponse"("questionId");

-- ============================================================
-- ClinicalSafetyRule / SafetyAssessment / HumanReview / ReferralRecord (module E: Clinical Safety)
-- ============================================================
CREATE TYPE "TriageResult" AS ENUM ('RED', 'YELLOW', 'GREEN');
CREATE TYPE "ReferralType" AS ENUM ('URGENCIA_EXTERNA', 'ESPECIALIDAD', 'OTRO');

CREATE TABLE "ClinicalSafetyRule" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "approvedBy" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "definition" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ClinicalSafetyRule_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClinicalSafetyRule_isActive_idx" ON "ClinicalSafetyRule"("isActive");
CREATE INDEX "ClinicalSafetyRule_name_idx" ON "ClinicalSafetyRule"("name");
CREATE INDEX "ClinicalSafetyRule_version_idx" ON "ClinicalSafetyRule"("version");

CREATE TABLE "SafetyAssessment" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "submissionId" UUID NOT NULL,
  "result" "TriageResult" NOT NULL,
  "assessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ruleVersion" TEXT NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SafetyAssessment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SafetyAssessment_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "IntakeSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "SafetyAssessment_submissionId_idx" ON "SafetyAssessment"("submissionId");
CREATE INDEX "SafetyAssessment_result_idx" ON "SafetyAssessment"("result");
CREATE INDEX "SafetyAssessment_assessedAt_idx" ON "SafetyAssessment"("assessedAt");

CREATE TABLE "HumanReview" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "assessmentId" UUID NOT NULL,
  "reviewerId" UUID NOT NULL,
  "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "outcome" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HumanReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "HumanReview_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "SafetyAssessment"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "HumanReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "HumanReview_assessmentId_idx" ON "HumanReview"("assessmentId");
CREATE INDEX "HumanReview_reviewerId_idx" ON "HumanReview"("reviewerId");

CREATE TABLE "ReferralRecord" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "assessmentId" UUID NOT NULL,
  "referralType" "ReferralType" NOT NULL,
  "destination" TEXT,
  "referredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ReferralRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReferralRecord_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "SafetyAssessment"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "ReferralRecord_assessmentId_idx" ON "ReferralRecord"("assessmentId");
CREATE INDEX "ReferralRecord_referralType_idx" ON "ReferralRecord"("referralType");

-- ============================================================
-- VisitorSession (visitor session mechanism for public portal/widget)
-- ============================================================
CREATE TABLE "VisitorSession" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "sessionId" TEXT NOT NULL,
  "organizationId" UUID,
  "clinicId" UUID,
  "branchId" UUID,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "VisitorSession_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "VisitorSession_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "VisitorSession_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "VisitorSession_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "VisitorSession_sessionId_key" ON "VisitorSession"("sessionId");
CREATE INDEX "VisitorSession_organizationId_idx" ON "VisitorSession"("organizationId");
CREATE INDEX "VisitorSession_clinicId_idx" ON "VisitorSession"("clinicId");
CREATE INDEX "VisitorSession_isActive_idx" ON "VisitorSession"("isActive");
CREATE INDEX "VisitorSession_expiresAt_idx" ON "VisitorSession"("expiresAt");