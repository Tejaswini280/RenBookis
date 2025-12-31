-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "notifications" JSONB,
ADD COLUMN     "rbac" JSONB,
ADD COLUMN     "security" JSONB;
