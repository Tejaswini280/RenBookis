-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'SuperAdmin';

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "autoApproveUnder" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN     "fiscalYearStart" TEXT NOT NULL DEFAULT 'January',
ADD COLUMN     "foundedYear" INTEGER,
ADD COLUMN     "industry" TEXT,
ADD COLUMN     "requireApproval" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "requireReceipts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'America/Los_Angeles';
