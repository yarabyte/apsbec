-- AlterTable
ALTER TABLE "Versement" ADD COLUMN "jetonIdempotence" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Versement_jetonIdempotence_key" ON "Versement"("jetonIdempotence");
