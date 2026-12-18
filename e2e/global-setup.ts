import { readFileSync } from "node:fs";
import path from "node:path";

import { MEMBRE_CAS_A, PRESIDENT, TRESORIER } from "./comptes";

function chargerEnv(): void {
  if (process.env.DATABASE_URL) return;
  const texte = readFileSync(path.join(process.cwd(), ".env"), "utf8");
  for (const ligne of texte.split(/\r?\n/)) {
    const propre = ligne.trim();
    if (!propre.startsWith("DATABASE_URL=")) continue;
    let valeur = propre.slice("DATABASE_URL=".length).trim();
    if (
      (valeur.startsWith('"') && valeur.endsWith('"')) ||
      (valeur.startsWith("'") && valeur.endsWith("'"))
    ) {
      valeur = valeur.slice(1, -1);
    }
    process.env.DATABASE_URL = valeur;
  }
}

const PREMIER_JANVIER = new Date("2027-01-01T00:00:00.000Z");
const CINQ_MARS = new Date("2027-03-05T00:00:00.000Z");

export default async function globalSetup(): Promise<void> {
  chargerEnv();
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL est requis pour les tests Playwright.");
  }

  const { hash } = await import("@node-rs/argon2");
  const { PrismaClient, Role, StatutMembre, TarifType } = await import(
    "@prisma/client"
  );
  const prisma = new PrismaClient();

  try {
    await prisma.reglages.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });

    const reglages = await prisma.reglages.findUniqueOrThrow({ where: { id: 1 } });
    if (reglages.jourLimite !== 10) {
      throw new Error(
        "Le cas A suppose un jour limite au 10. Réglez-le avant les tests de bout en bout.",
      );
    }

    async function compte(
      modele: {
        telephone: string;
        pin: string;
        nom: string;
        prenom: string;
      },
      roles: Array<"TRESORIER" | "PRESIDENT" | "MEMBRE">,
    ) {
      const existant = await prisma.membre.findUnique({
        where: { telephone: modele.telephone },
        select: { id: true, nom: true },
      });
      if (existant && !existant.nom.startsWith("E2E")) {
        throw new Error(
          `Le numéro ${modele.telephone} est déjà utilisé par un autre membre.`,
        );
      }

      const pinHash = await hash(modele.pin);
      const data = {
        nom: modele.nom,
        prenom: modele.prenom,
        pinHash,
        pinLongueur: modele.pin.length,
        pinAChanger: false,
        roles: roles.map((role) => Role[role]),
        statut: StatutMembre.ACTIF,
        cotisant: true,
        moisAdhesion: PREMIER_JANVIER,
        soldeOuverture: 0,
        echecsConnexion: 0,
        bloqueJusqua: null,
        dateNaissance: new Date("1990-06-15T00:00:00.000Z"),
      };

      return prisma.membre.upsert({
        where: { telephone: modele.telephone },
        update: data,
        create: { ...data, telephone: modele.telephone },
      });
    }

    const tresorier = await compte(TRESORIER, ["TRESORIER", "MEMBRE"]);
    await compte(PRESIDENT, ["PRESIDENT", "MEMBRE"]);
    const membre = await compte(MEMBRE_CAS_A, ["MEMBRE"]);

    const versements = await prisma.versement.findMany({
      where: { membreId: membre.id },
      select: { id: true },
    });
    const versementIds = versements.map((versement) => versement.id);
    await prisma.imputation.deleteMany({ where: { membreId: membre.id } });
    await prisma.journalAudit.deleteMany({
      where: {
        OR: [
          { entiteId: { in: [membre.id, ...versementIds] } },
          { acteurId: membre.id },
        ],
      },
    });
    await prisma.versement.deleteMany({ where: { membreId: membre.id } });
    await prisma.session.deleteMany({
      where: { membreId: { in: [membre.id, tresorier.id] } },
    });

    for (const tarif of [
      { type: TarifType.INSCRIPTION, montant: 5000 },
      { type: TarifType.MENSUALITE, montant: 2000 },
    ]) {
      await prisma.tarif.upsert({
        where: {
          type_dateEffet: { type: tarif.type, dateEffet: PREMIER_JANVIER },
        },
        update: { montant: tarif.montant },
        create: {
          type: tarif.type,
          montant: tarif.montant,
          dateEffet: PREMIER_JANVIER,
          createdById: tresorier.id,
        },
      });
    }

    const plusTard = await prisma.tarif.findFirst({
      where: {
        dateEffet: { gt: PREMIER_JANVIER, lte: CINQ_MARS },
      },
    });
    if (plusTard) {
      throw new Error(
        "Un tarif entre janvier et mars 2027 empêcherait le reçu du cas A.",
      );
    }

    await prisma.categorieDepense.upsert({
      where: { nom: "Matériel sportif" },
      update: { actif: true },
      create: { nom: "Matériel sportif" },
    });
  } finally {
    await prisma.$disconnect();
  }
}
