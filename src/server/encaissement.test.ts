import { readFileSync } from "node:fs";
import { StatutMembre, TarifType } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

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
  ? await Promise.all([
      import("@/lib/db"),
      import("@/lib/ledger"),
      import("@/lib/membres/liste"),
      import("@/lib/whatsapp/recu"),
      import("@/server/encaissement"),
      import("@/server/ledger-service"),
    ])
  : null;

const prisma = modules?.[0].prisma;
const etat = modules?.[1].etat;
const imputer = modules?.[1].imputer;
const nomAffiche = modules?.[2].nomAffiche;
const texteRecu = modules?.[3].texteRecu;
const enregistrerVersement = modules?.[4].enregistrerVersement;
const annulerVersement = modules?.[4].annulerVersement;
const chargerEntreeLedger = modules?.[5].chargerEntreeLedger;

const DATE_MARS = new Date("2027-03-05T00:00:00.000Z");
const PREMIER_JANVIER = new Date("2027-01-01T00:00:00.000Z");
const ESPACE = "\u00A0";

const ACTEUR = {
  nom: "Nkolo",
  prenom: "Jean",
};

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: { nom: { startsWith: "ZZENC" } },
    select: { id: true },
  });
  const ids = membres.map((membre) => membre.id);
  if (ids.length === 0) return;
  const versements = await prisma.versement.findMany({
    where: { membreId: { in: ids } },
    select: { id: true },
  });
  const versementIds = versements.map((versement) => versement.id);
  await prisma.imputation.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.journalAudit.deleteMany({
    where: {
      OR: [
        { entiteId: { in: [...ids, ...versementIds] } },
        { acteurId: { in: ids } },
      ],
    },
  });
  await prisma.versement.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.participationExceptionnelle.deleteMany({
    where: { membreId: { in: ids } },
  });
  await prisma.session.deleteMany({ where: { membreId: { in: ids } } });
  await prisma.membre.deleteMany({ where: { id: { in: ids } } });
}

async function assurerReferentiel() {
  if (!prisma) return;
  await prisma.reglages.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  for (const tarif of [
    { type: TarifType.INSCRIPTION, montant: 5000 },
    { type: TarifType.MENSUALITE, montant: 2000 },
  ]) {
    await prisma.tarif.upsert({
      where: {
        type_dateEffet: { type: tarif.type, dateEffet: PREMIER_JANVIER },
      },
      update: {},
      create: {
        type: tarif.type,
        montant: tarif.montant,
        dateEffet: PREMIER_JANVIER,
        createdById: "test-p6",
      },
    });
  }
}

async function creerMembre(suffixe: string) {
  return prisma!.membre.create({
    data: {
      nom: `ZZENC${suffixe}`,
      prenom: "Paul",
      telephone: `+23781100000${suffixe}`,
      dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
      pinHash: "test",
      roles: ["MEMBRE"],
      cotisant: true,
      statut: StatutMembre.ACTIF,
      dateDemande: new Date("2027-01-05T00:00:00.000Z"),
      moisAdhesion: PREMIER_JANVIER,
    },
  });
}

describe.skipIf(!prisma)("encaissement", () => {
  beforeAll(async () => {
    await nettoyer();
    await assurerReferentiel();
  });

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("n'enregistre qu'un versement pour deux envois du même jeton", async () => {
    const membre = await creerMembre("1");
    const saisie = {
      membreId: membre.id,
      montant: 2_000,
      mode: "ESPECES" as const,
      reference: null,
      date: DATE_MARS,
      jeton: "jeton-double-encaissement-01",
    };
    const acteur = { ...ACTEUR, id: membre.id };
    const [premier, second] = await Promise.all([
      enregistrerVersement!(acteur, saisie),
      enregistrerVersement!(acteur, saisie),
    ]);

    expect(premier.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (!premier.ok || !second.ok) return;
    expect(premier.versementId).toBe(second.versementId);

    const nombre = await prisma!.versement.count({
      where: { jetonIdempotence: saisie.jeton },
    });
    expect(nombre).toBe(1);

    const autre = await enregistrerVersement!(acteur, {
      ...saisie,
      jeton: "jeton-double-encaissement-02",
      montant: 2_000,
    });
    expect(autre.ok).toBe(true);
    if (autre.ok) expect(autre.versementId).not.toBe(premier.versementId);
  });

  it("fige le reçu du cas A puis retrouve l'état d'avant à l'annulation", async () => {
    const membre = await creerMembre("2");
    const acteur = { ...ACTEUR, id: membre.id };
    const avant = etat!({
      ...(await chargerEntreeLedger!(membre.id)),
      dateRef: DATE_MARS,
    });

    const enregistre = await enregistrerVersement!(acteur, {
      membreId: membre.id,
      montant: 10_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: "jeton-cas-a-10000",
    });
    expect(enregistre.ok).toBe(true);
    if (!enregistre.ok) return;

    const stocke = await prisma!.versement.findUniqueOrThrow({
      where: { id: enregistre.versementId },
    });
    const entree = await chargerEntreeLedger!(membre.id);
    const complet = imputer!(entree);
    const situation = etat!({ ...entree, dateRef: DATE_MARS });
    const attendu = texteRecu!({
      numero: stocke.numeroRecu,
      membre: { nom: membre.nom, prenom: membre.prenom },
      date: DATE_MARS,
      mode: "ESPECES",
      reference: null,
      montant: 10_000,
      imputations: complet.imputations.filter(
        (ligne) => ligne.versementId === stocke.id,
      ),
      echeances: complet.echeances,
      etatApres: situation,
      tresorier: nomAffiche!(acteur.nom, acteur.prenom),
      jourLimite: entree.reglages.jourLimite,
      nomAssociation: "APSBEC",
    });

    expect(stocke.texteRecu).toBe(attendu);
    expect(stocke.numeroRecu).toMatch(/^2027-\d{4}$/);
    expect(stocke.texteRecu).toContain(
      `• Mars 2027 : 1${ESPACE}000 (reste 1${ESPACE}000 avant le 10/03)`,
    );
    expect(stocke.texteRecu).toContain("Situation : ✅ à jour");
    expect(situation.montantDu).toBe(0);
    expect(situation.pastille).toBe("A_JOUR");

    const annulation = await annulerVersement!(
      acteur.id,
      stocke.id,
      "versement de test à retirer",
    );
    expect(annulation.ok).toBe(true);
    if (annulation.ok) {
      expect(annulation.texte).toContain(stocke.numeroRecu);
      expect(annulation.lien).toContain(
        `https://wa.me/${membre.telephone.slice(1)}`,
      );
    }

    const restaure = etat!({
      ...(await chargerEntreeLedger!(membre.id)),
      dateRef: DATE_MARS,
    });
    expect(restaure).toEqual(avant);

    const barre = await prisma!.versement.findUniqueOrThrow({
      where: { id: stocke.id },
    });
    expect(barre.annule).toBe(true);
    expect(barre.motifAnnulation).toBe("versement de test à retirer");
  });
});
