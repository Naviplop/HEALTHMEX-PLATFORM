-- Migration: Drop plaintext `value` column from PatientIdentifier
-- The `value` column contained plaintext CURP/RFC/passport data.
-- It has been replaced by encrypted `ciphertext` + `iv` + `authTag`
-- with `valueHmac` for duplicate detection.
-- All data in `value` is permanently removed. This is safe because:
-- - Encrypted values are stored in ciphertext/iv/authTag
-- - HMAC values are stored in valueHmac
-- - No plaintext identifiers should remain in the database

ALTER TABLE "PatientIdentifier" DROP COLUMN "value";
