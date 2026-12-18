-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'TRESORIER', 'PRESIDENT', 'BUREAU', 'MEMBRE');

-- CreateEnum
CREATE TYPE "StatutMembre" AS ENUM ('EN_ATTENTE', 'ACTIF', 'SUSPENDU', 'DEMISSIONNAIRE', 'REFUSE');

-- CreateEnum
CREATE TYPE "TarifType" AS ENUM ('INSCRIPTION', 'MENSUALITE');

-- CreateEnum
CREATE TYPE "ModePaiement" AS ENUM ('ESPECES', 'MOBILE_MONEY');

-- CreateEnum
CREATE TYPE "VersementType" AS ENUM ('COTISATION', 'EXCEPTIONNELLE');

-- CreateEnum
CREATE TYPE "EcheanceType" AS ENUM ('OUVERTURE', 'INSCRIPTION', 'MENSUALITE');

-- CreateEnum
CREATE TYPE "ExceptionnelleType" AS ENUM ('FIXE_TOUS', 'FIXE_CHOISIS', 'LIBRE');

-- CreateEnum
CREATE TYPE "DepenseStatut" AS ENUM ('A_VALIDER', 'VALIDEE', 'REJETEE');

-- CreateTable
CREATE TABLE "Reglages" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nomAssociation" TEXT NOT NULL DEFAULT 'APSBEC',
    "jourLimite" INTEGER NOT NULL DEFAULT 10,
    "seuilRetardMois" INTEGER NOT NULL DEFAULT 2,
    "telephoneTresorier" TEXT,
    "soldeInitialCaisse" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reglages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tarif" (
    "id" TEXT NOT NULL,
    "type" "TarifType" NOT NULL,
    "montant" INTEGER NOT NULL,
    "dateEffet" DATE NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tarif_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membre" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "dateNaissance" DATE NOT NULL,
    "pinHash" TEXT NOT NULL,
    "roles" "Role"[] DEFAULT ARRAY['MEMBRE']::"Role"[],
    "cotisant" BOOLEAN NOT NULL DEFAULT true,
    "statut" "StatutMembre" NOT NULL DEFAULT 'EN_ATTENTE',
    "dateDemande" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "moisAdhesion" DATE,
    "moisDemission" DATE,
    "soldeOuverture" INTEGER NOT NULL DEFAULT 0,
    "motifRefus" TEXT,
    "valideParId" TEXT,
    "valideLe" TIMESTAMP(3),
    "echecsConnexion" INTEGER NOT NULL DEFAULT 0,
    "bloqueJusqua" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Membre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Suspension" (
    "id" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,
    "moisDebut" DATE NOT NULL,
    "moisFin" DATE,
    "motif" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Suspension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Versement" (
    "id" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,
    "type" "VersementType" NOT NULL,
    "exceptionnelleId" TEXT,
    "montant" INTEGER NOT NULL,
    "mode" "ModePaiement" NOT NULL,
    "reference" TEXT,
    "date" DATE NOT NULL,
    "numeroRecu" TEXT NOT NULL,
    "texteRecu" TEXT NOT NULL,
    "annule" BOOLEAN NOT NULL DEFAULT false,
    "motifAnnulation" TEXT,
    "annuleLe" TIMESTAMP(3),
    "annuleParId" TEXT,
    "saisiParId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Versement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Imputation" (
    "id" TEXT NOT NULL,
    "versementId" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,
    "echeance" "EcheanceType" NOT NULL,
    "annee" INTEGER,
    "mois" INTEGER,
    "montant" INTEGER NOT NULL,

    CONSTRAINT "Imputation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompteurRecu" (
    "annee" INTEGER NOT NULL,
    "dernier" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CompteurRecu_pkey" PRIMARY KEY ("annee")
);

-- CreateTable
CREATE TABLE "CotisationExceptionnelle" (
    "id" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "type" "ExceptionnelleType" NOT NULL,
    "montant" INTEGER,
    "dateLimite" DATE,
    "objectif" INTEGER,
    "cloturee" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CotisationExceptionnelle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParticipationExceptionnelle" (
    "cotisationId" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,

    CONSTRAINT "ParticipationExceptionnelle_pkey" PRIMARY KEY ("cotisationId","membreId")
);

-- CreateTable
CREATE TABLE "CategorieDepense" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CategorieDepense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Depense" (
    "id" TEXT NOT NULL,
    "montant" INTEGER NOT NULL,
    "categorieId" TEXT NOT NULL,
    "motif" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "justificatif" TEXT,
    "statut" "DepenseStatut" NOT NULL DEFAULT 'A_VALIDER',
    "saisieParId" TEXT NOT NULL,
    "valideeParId" TEXT,
    "valideeLe" TIMESTAMP(3),
    "motifRejet" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Depense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalAudit" (
    "id" TEXT NOT NULL,
    "acteurId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entite" TEXT NOT NULL,
    "entiteId" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tarif_type_dateEffet_key" ON "Tarif"("type", "dateEffet");

-- CreateIndex
CREATE UNIQUE INDEX "Membre_telephone_key" ON "Membre"("telephone");

-- CreateIndex
CREATE UNIQUE INDEX "Versement_numeroRecu_key" ON "Versement"("numeroRecu");

-- CreateIndex
CREATE INDEX "Versement_membreId_date_idx" ON "Versement"("membreId", "date");

-- CreateIndex
CREATE INDEX "Imputation_membreId_idx" ON "Imputation"("membreId");

-- CreateIndex
CREATE UNIQUE INDEX "CategorieDepense_nom_key" ON "CategorieDepense"("nom");

-- CreateIndex
CREATE INDEX "JournalAudit_entite_entiteId_idx" ON "JournalAudit"("entite", "entiteId");

-- AddForeignKey
ALTER TABLE "Suspension" ADD CONSTRAINT "Suspension_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Versement" ADD CONSTRAINT "Versement_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Versement" ADD CONSTRAINT "Versement_exceptionnelleId_fkey" FOREIGN KEY ("exceptionnelleId") REFERENCES "CotisationExceptionnelle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Imputation" ADD CONSTRAINT "Imputation_versementId_fkey" FOREIGN KEY ("versementId") REFERENCES "Versement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Imputation" ADD CONSTRAINT "Imputation_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParticipationExceptionnelle" ADD CONSTRAINT "ParticipationExceptionnelle_cotisationId_fkey" FOREIGN KEY ("cotisationId") REFERENCES "CotisationExceptionnelle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParticipationExceptionnelle" ADD CONSTRAINT "ParticipationExceptionnelle_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Depense" ADD CONSTRAINT "Depense_categorieId_fkey" FOREIGN KEY ("categorieId") REFERENCES "CategorieDepense"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
