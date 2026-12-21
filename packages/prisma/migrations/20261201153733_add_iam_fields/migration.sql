/*
  Warnings:

  - You are about to drop the column `role` on the `OrganizationMembership` table. All the data in the column will be lost.
  - Added the required column `roleId` to the `OrganizationMembership` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "OrganizationMembership" DROP COLUMN "role",
ADD COLUMN     "branchId" UUID,
ADD COLUMN     "clinicId" UUID,
ADD COLUMN     "roleId" UUID NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "passwordHash" TEXT;

-- CreateIndex
CREATE INDEX "OrganizationMembership_clinicId_idx" ON "OrganizationMembership"("clinicId");

-- CreateIndex
CREATE INDEX "OrganizationMembership_branchId_idx" ON "OrganizationMembership"("branchId");

-- AddForeignKey
ALTER TABLE "OrganizationMembership" ADD CONSTRAINT "OrganizationMembership_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembership" ADD CONSTRAINT "OrganizationMembership_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembership" ADD CONSTRAINT "OrganizationMembership_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
