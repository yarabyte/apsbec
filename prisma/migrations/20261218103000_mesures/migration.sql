-- CreateEnum
CREATE TYPE "TypeMesure" AS ENUM ('POIDS', 'TAILLE', 'TOUR_TAILLE');

-- CreateTable
CREATE TABLE "Mesure" (
    "id" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,
    "type" "TypeMesure" NOT NULL,
    "valeur" INTEGER NOT NULL,
    "datePrise" DATE NOT NULL,
    "note" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mesure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Mesure_membreId_type_datePrise_idx" ON "Mesure"("membreId", "type", "datePrise");

-- AddForeignKey
ALTER TABLE "Mesure" ADD CONSTRAINT "Mesure_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
