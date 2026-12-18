-- AlterTable
ALTER TABLE "Membre" ADD COLUMN "pinLongueur" INTEGER,
ADD COLUMN "pinAChanger" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "JournalAudit_createdAt_idx" ON "JournalAudit"("createdAt");
