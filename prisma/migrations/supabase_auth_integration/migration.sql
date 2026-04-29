-- Update User table for Supabase Auth integration
ALTER TABLE "User" ADD COLUMN "supabaseUserId" TEXT;

-- Drop password-related columns
ALTER TABLE "User" DROP COLUMN "passwordHash";

-- Make supabaseUserId unique and non-nullable after data migration
-- Note: In production, migrate existing users first
ALTER TABLE "User" ALTER COLUMN "supabaseUserId" SET NOT NULL;
CREATE UNIQUE INDEX "User_supabaseUserId_key" ON "User"("supabaseUserId");

-- Drop the Session table entirely
DROP TABLE "Session";

-- Update User table timestamp if needed
ALTER TABLE "User" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;
