import { readFileSync } from "node:fs";
import { ModePaiement, Role, StatutMembre, VersementType } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { imputer } from "@/lib/ledger";

function chargerEnv(): void {
  if (process.env.DATABASE_URL) return;
  try {
    const texte = readFileSync(new URL("../../.env", import.meta.url), "utf8");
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
  } catch {
    // Pas de fichier .env : les tests d'intégration sont ignorés.
  }
}

chargerEnv();

const modules = process.env.DATABASE_URL
  ? await Promise.all([import("@/lib/db"), import("@/server/ledger-service")])
  : null;

const prisma = modules?.[0].prisma;
const chargerTousLesEtats = modules?.[1].chargerTousLesEtats;
const chargerEntreeLedger = modules?.[1].chargerEntreeLedger;
const recalculerMembre = modules?.[1].recalculerMembre;

const DATE_REF = new Date("2027-03-15T00:00:00.000Z");

function clientCompte(base: NonNullable<typeof prisma>) {
  let n = 0;
  const client = new Proxy(base, {
    get(cible, prop, recepteur) {
      if (prop === "$queryRaw") {
        const requete = cible.$queryRaw.bind(cible);
        return (morceaux: TemplateStringsArray, ...valeurs: unknown[]) => {
          n += 1;
          return requete(morceaux, ...valeurs);
        };
      }
      if (
        prop === "membre" ||
        prop === "suspension" ||
        prop === "versement"
      ) {
        const modele = Reflect.get(cible, prop, recepteur) as {
          findMany: (...args: unknown[]) => Promise<unknown>;
        };
        return new Proxy(modele, {
          get(modeleCible, modeleProp, modeleRecepteur) {
            if (modeleProp === "findMany") {
              return (...args: unknown[]) => {
                n += 1;
                return modeleCible.findMany(...args);
              };
            }
            return Reflect.get(modeleCible, modeleProp, modeleRecepteur);
          },
        });
      }
      return Reflect.get(cible, prop, recepteur);
    },
  });

  return {
    client: client as NonNullable<typeof prisma>,
    lire: () => n,
  };
}

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: { nom: { startsWith: "ZZTEST" } },
    select: { id: true },
  });
  const ids = membres.map((membre) => membre.id);
  if (ids.length === 0) return;
  await prisma.imputation.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.versement.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.suspension.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.session.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.participationExceptionnelle.deleteMany({
    where: { membreId: { in: ids } },
  });
  await prisma.journalAudit.deleteMany({ where: { entiteId: { in: ids } } });
  await prisma.membre.deleteMany({ where: { id: { in: ids } } });
}

async function assurerReferentiel() {
  if (!prisma) return;
  await prisma.reglages.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  const nombre = await prisma.tarif.count();
  if (nombre > 0) return;
  await prisma.tarif.createMany({
    data: [
      {
        type: "INSCRIPTION",
        montant: 5000,
        dateEffet: new Date("2027-01-01T00:00:00.000Z"),
        createdById: "test-p5",
      },
      {
        type: "MENSUALITE",
        montant: 2000,
        dateEffet: new Date("2027-01-01T00:00:00.000Z"),
        createdById: "test-p5",
      },
    ],
  });
}

describe.skipIf(!prisma)("ledger-service", () => {
  beforeAll(async () => {
    await nettoyer();
    await assurerReferentiel();
    await prisma!.membre.createMany({
      data: Array.from({ length: 200 }, (_, index) => ({
        nom: `ZZTEST${String(index).padStart(3, "0")}`,
        prenom: "Membre",
        telephone: `+23780${String(index).padStart(7, "0")}`,
        dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
        pinHash: "test",
        roles: [Role.MEMBRE],
        cotisant: true,
        statut: StatutMembre.ACTIF,
        dateDemande: new Date("2027-01-05T00:00:00.000Z"),
        moisAdhesion: new Date("2027-01-01T00:00:00.000Z"),
      })),
    });
  }, 30_000);

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("répond en moins de 300 ms pour 200 membres", async () => {
    await prisma!.$queryRaw`SELECT 1`;
    // Échauffement + meilleure de 3 mesures (charge machine locale variable).
    await chargerTousLesEtats!(DATE_REF);
    let meilleure = Number.POSITIVE_INFINITY;
    let etats = await chargerTousLesEtats!(DATE_REF);
    for (let i = 0; i < 3; i += 1) {
      const debut = performance.now();
      etats = await chargerTousLesEtats!(DATE_REF);
      meilleure = Math.min(meilleure, performance.now() - debut);
    }
    const trouves = etats.filter((etat) => etat.nom.startsWith("ZZTEST"));
    expect(trouves).toHaveLength(200);
    expect(meilleure).toBeLessThan(300);
  });

  it("utilise quatre lectures", async () => {
    const compteur = clientCompte(prisma!);
    await chargerTousLesEtats!(DATE_REF, compteur.client);
    expect(compteur.lire()).toBe(4);
  });

  it("remplace les imputations par le résultat du moteur", async () => {
    const membre = await prisma!.membre.create({
      data: {
        nom: "ZZTESTPAY",
        prenom: "Cas",
        telephone: "+237809999001",
        dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
        pinHash: "test",
        roles: [Role.MEMBRE],
        statut: StatutMembre.ACTIF,
        dateDemande: new Date("2027-03-15T00:00:00.000Z"),
        moisAdhesion: new Date("2027-03-01T00:00:00.000Z"),
      },
    });
    const versement = await prisma!.versement.create({
      data: {
        membreId: membre.id,
        type: VersementType.COTISATION,
        montant: 9000,
        mode: ModePaiement.ESPECES,
        date: new Date("2027-03-15T00:00:00.000Z"),
        numeroRecu: `ZZTEST-${membre.id}`,
        texteRecu: "test",
        saisiParId: membre.id,
      },
    });
    await prisma!.imputation.create({
      data: {
        versementId: versement.id,
        membreId: membre.id,
        echeance: "MENSUALITE",
        annee: 2027,
        mois: 1,
        montant: 1,
      },
    });

    const attendu = imputer(await chargerEntreeLedger!(membre.id)).imputations
      .filter((ligne) => ligne.versementId !== "ouverture")
      .map((ligne) => ({
        versementId: ligne.versementId,
        echeance: ligne.type,
        annee: ligne.annee,
        mois: ligne.mois,
        montant: ligne.montant,
      }));

    await prisma!.$transaction(async (tx) => {
      await recalculerMembre!(membre.id, tx);
    });

    const stockees = await prisma!.imputation.findMany({
      where: { membreId: membre.id },
      select: {
        versementId: true,
        echeance: true,
        annee: true,
        mois: true,
        montant: true,
      },
    });

    expect(stockees).toHaveLength(attendu.length);
    expect(stockees).toEqual(expect.arrayContaining(attendu));
    expect(stockees.some((ligne) => ligne.montant === 1)).toBe(false);
  });

  it("n'enregistre pas le crédit virtuel d'ouverture", async () => {
    const membre = await prisma!.membre.create({
      data: {
        nom: "ZZTESTOUV",
        prenom: "Avance",
        telephone: "+237809999002",
        dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
        pinHash: "test",
        roles: [Role.MEMBRE],
        statut: StatutMembre.ACTIF,
        dateDemande: new Date("2027-01-15T00:00:00.000Z"),
        moisAdhesion: new Date("2027-01-01T00:00:00.000Z"),
        soldeOuverture: -4000,
      },
    });

    await prisma!.$transaction(async (tx) => {
      await recalculerMembre!(membre.id, tx);
    });

    const stockees = await prisma!.imputation.count({
      where: { membreId: membre.id },
    });
    expect(stockees).toBe(0);
  });
});
