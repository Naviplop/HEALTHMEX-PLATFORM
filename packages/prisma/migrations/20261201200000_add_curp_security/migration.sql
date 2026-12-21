-- Migration: Add CURP security fields to PatientIdentifier
-- Replaces plaintext `value` with encrypted ciphertext + HMAC
-- Existing plaintext values in `value` column are preserved during transition

-- Step 1: Add new encrypted fields (nullable for transition)
ALTER TABLE "PatientIdentifier" ADD COLUMN "organizationId" UUID;
ALTER TABLE "PatientIdentifier" ADD COLUMN "ciphertext" TEXT;
ALTER TABLE "PatientIdentifier" ADD COLUMN "iv" TEXT;
ALTER TABLE "PatientIdentifier" ADD COLUMN "authTag" TEXT;

-- Step 2: Make valueHmac NOT NULL (set default for existing rows)
ALTER TABLE "PatientIdentifier" ALTER COLUMN "valueHmac" SET NOT NULL;
ALTER TABLE "PatientIdentifier" ALTER COLUMN "valueHmac" SET DEFAULT '';

-- Step 3: Add foreign key for organizationId
ALTER TABLE "PatientIdentifier" ADD CONSTRAINT "PatientIdentifier_organizationId_fkey" 
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Step 4: Add unique index per organization + type + valueHmac
-- This prevents duplicate identifiers within the same organization
CREATE UNIQUE INDEX "PatientIdentifier_organizationId_type_valueHmac_key" 
  ON "PatientIdentifier"("organizationId", "type", "valueHmac");

-- NOTE: The `value` column (plaintext) is kept for backward compatibility.
-- A separate data migration should encrypt existing plaintext values into
-- ciphertext/iv/authTag and compute valueHmac, after which `value` can be dropped.
-- Do NOT print or log CURP values during data migration.
