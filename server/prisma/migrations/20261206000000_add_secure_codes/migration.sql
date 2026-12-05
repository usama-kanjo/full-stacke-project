-- AlterTable
ALTER TABLE "users"
    ALTER COLUMN "emailVerificationCode" TYPE VARCHAR(64),
    ALTER COLUMN "passwordResetCode" TYPE VARCHAR(64),
    ADD COLUMN "emailVerificationAttempts" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "passwordResetAttempts" INTEGER NOT NULL DEFAULT 0;

-- DropIndex
DROP INDEX IF EXISTS "users_emailVerificationCode_idx";

-- Invalidate legacy plaintext codes so no verifiable secret stays readable
UPDATE "users"
SET "emailVerificationCode" = NULL,
    "emailVerificationExpires" = NULL,
    "passwordResetCode" = NULL,
    "passwordResetExpires" = NULL;
