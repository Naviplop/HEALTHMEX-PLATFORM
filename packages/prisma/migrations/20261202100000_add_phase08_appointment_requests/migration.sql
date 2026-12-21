-- Migration: Add PHASE 08 models (Appointment Requests)
-- Additive migration — no existing tables or columns are modified or dropped

-- ============================================================
-- AppointmentStatus enum
-- ============================================================
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED');

-- ============================================================
-- AppointmentRequest (PHASE 08: Solicitudes de citas y gestión de recepción)
-- ============================================================
CREATE TABLE "AppointmentRequest" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "patientId" UUID NOT NULL,
  "clinicId" UUID NOT NULL,
  "branchId" UUID,
  "requestedDateTime" TIMESTAMP(3) NOT NULL,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
  "reason" TEXT,
  "notes" TEXT,
  "createdById" UUID NOT NULL,
  "confirmedById" UUID,
  "confirmedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "cancellationReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AppointmentRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AppointmentRequest_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AppointmentRequest_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AppointmentRequest_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "AppointmentRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AppointmentRequest_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "AppointmentRequest_patientId_idx" ON "AppointmentRequest"("patientId");
CREATE INDEX "AppointmentRequest_clinicId_idx" ON "AppointmentRequest"("clinicId");
CREATE INDEX "AppointmentRequest_branchId_idx" ON "AppointmentRequest"("branchId");
CREATE INDEX "AppointmentRequest_status_idx" ON "AppointmentRequest"("status");
CREATE INDEX "AppointmentRequest_requestedDateTime_idx" ON "AppointmentRequest"("requestedDateTime");
CREATE INDEX "AppointmentRequest_createdAt_idx" ON "AppointmentRequest"("createdAt");
