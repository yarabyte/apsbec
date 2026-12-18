import { readFileSync } from "node:fs";
import { StatutMembre, TarifType, VersementType } from "@prisma/client";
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
      import("@/server/encaissement"),
      import("@/server/exceptionnelles"),
      import("@/server/ledger-service"),
    ])
  : null;

const prisma = modules?.[0].prisma;
const etat = modules?.[1].etat;
const enregistrerVersement = modules?.[2].enregistrerVersement;
const creerCotisation = modules?.[3].creerCotisation;
const ajouterParticipant = modules?.[3].ajouterParticipant;
const retirerParticipant = modules?.[3].retirerParticipant;
const cloturerCotisation = modules?.[3].cloturerCotisation;
const chargerDetail = modules?.[3].chargerDetail;
const listerCotisations = modules?.[3].listerCotisations;
const chargerEntreeLedger = modules?.[4].chargerEntreeLedger;

const DATE_MARS = new Date("2027-03-05T00:00:00.000Z");
const PREMIER_JANVIER = new Date("2027-01-01T00:00:00.000Z");
const ESPACE = "\u00A0";
const JETON = "0123456789abcdef0123";

const ACTEUR = { nom: "Nkolo", prenom: "Jean" };

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: {
      OR: [
        { nom: { startsWith: "ZZEXC" } },
        { telephone: { startsWith: "+237822000" } },
      ],
    },
    select: { id: true },
  });
  const ids = membres.map((membre) => membre.id);
  const cotisations = await prisma.cotisationExceptionnelle.findMany({
    where: {
      OR: [
        { titre: { startsWith: "ZZEXC" } },
        ...(ids.length > 0 ? [{ createdById: { in: ids } }] : []),
      ],
    },
    select: { id: true },
  });
  const cotisationIds = cotisations.map((cotisation) => cotisation.id);
  const versements = await prisma.versement.findMany({
    where: {
      OR: [
        ...(ids.length > 0 ? [{ membreId: { in: ids } }] : []),
        ...(cotisationIds.length > 0
          ? [{ exceptionnelleId: { in: cotisationIds } }]
          : []),
      ],
    },
    select: { id: true },
  });
  const versementIds = versements.map((versement) => versement.id);
  if (ids.length > 0 || versementIds.length > 0) {
    await prisma.imputation.deleteMany({
      where: {
        OR: [
          ...(ids.length > 0 ? [{ membreId: { in: ids } }] : []),
          ...(versementIds.length > 0
            ? [{ versementId: { in: versementIds } }]
            : []),
        ],
      },
    });
  }
  const cibles = [...ids, ...cotisationIds, ...versementIds];
  if (cibles.length > 0 || ids.length > 0) {
    await prisma.journalAudit.deleteMany({
      where: {
        OR: [
          ...(cibles.length > 0 ? [{ entiteId: { in: cibles } }] : []),
          ...(ids.length > 0 ? [{ acteurId: { in: ids } }] : []),
        ],
      },
    });
  }
  if (versementIds.length > 0) {
    await prisma.versement.deleteMany({ where: { id: { in: versementIds } } });
  }
  if (cotisationIds.length > 0 || ids.length > 0) {
    await prisma.participationExceptionnelle.deleteMany({
      where: {
        OR: [
          ...(cotisationIds.length > 0
            ? [{ cotisationId: { in: cotisationIds } }]
            : []),
          ...(ids.length > 0 ? [{ membreId: { in: ids } }] : []),
        ],
      },
    });
  }
  if (cotisationIds.length > 0) {
    await prisma.cotisationExceptionnelle.deleteMany({
      where: { id: { in: cotisationIds } },
    });
  }
  if (ids.length > 0) {
    await prisma.session.deleteMany({ where: { membreId: { in: ids } } });
    await prisma.membre.deleteMany({ where: { id: { in: ids } } });
  }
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
        createdById: "test-p8",
      },
    });
  }
}

async function creerMembre(
  suffixe: string,
  statut: StatutMembre = StatutMembre.ACTIF,
  cotisant = true,
) {
  return prisma!.membre.create({
    data: {
      nom: `ZZEXC${suffixe}`,
      prenom: "Paul",
      telephone: `+23782200000${suffixe}`,
      dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
      pinHash: "test",
      roles: ["MEMBRE"],
      cotisant,
      statut,
      dateDemande: new Date("2027-01-05T00:00:00.000Z"),
      moisAdhesion: PREMIER_JANVIER,
    },
  });
}

async function fiche(membreId: string) {
  const entree = await chargerEntreeLedger!(membreId);
  const situation = etat!({ ...entree, dateRef: DATE_MARS });
  const imputations = await prisma!.imputation.findMany({
    where: { membreId },
    select: {
      id: true,
      versementId: true,
      echeance: true,
      annee: true,
      mois: true,
      montant: true,
    },
    orderBy: { id: "asc" },
  });
  return {
    situation,
    imputations,
    versements: entree.versements.map((versement) => versement.id).sort(),
  };
}

describe.skipIf(!prisma)("cotisations exceptionnelles", () => {
  beforeAll(async () => {
    await nettoyer();
    await assurerReferentiel();
  });

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("encaisse 5 000 sur une tenue à 10 000 sans changer la fiche", async () => {
    const [un, deux, trois] = await Promise.all([
      creerMembre("1"),
      creerMembre("2"),
      creerMembre("3"),
    ]);
    const cree = await creerCotisation!(un.id, {
      titre: "ZZEXC Tenue",
      type: "FIXE_CHOISIS",
      montant: 10_000,
      objectif: null,
      dateLimite: new Date("2027-03-31T00:00:00.000Z"),
      membreIds: [un.id, deux.id, trois.id],
    });
    expect(cree.ok).toBe(true);
    if (!cree.ok) return;

    const avant = await fiche(un.id);
    expect(avant.situation.montantDu).toBeGreaterThan(5_000);
    const acteur = { ...ACTEUR, id: un.id };
    const paiement = await enregistrerVersement!(acteur, {
      membreId: un.id,
      montant: 5_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-tenue-5000`,
      exceptionnelleId: cree.id,
    });
    expect(paiement.ok).toBe(true);
    if (!paiement.ok) return;

    const apres = await fiche(un.id);
    expect(apres.situation).toEqual(avant.situation);
    expect(apres.imputations).toEqual(avant.imputations);
    expect(apres.versements).toEqual(avant.versements);
    expect(apres.versements).not.toContain(paiement.versementId);

    const stocke = await prisma!.versement.findUniqueOrThrow({
      where: { id: paiement.versementId },
      include: { imputations: true },
    });
    expect(stocke.type).toBe(VersementType.EXCEPTIONNELLE);
    expect(stocke.exceptionnelleId).toBe(cree.id);
    expect(stocke.imputations).toHaveLength(0);
    expect(stocke.numeroRecu).toMatch(/^2027-\d{4}$/);
    expect(stocke.texteRecu).toContain(
      `Pour : ZZEXC Tenue — payé 5${ESPACE}000 / 10${ESPACE}000`,
    );
    expect(stocke.texteRecu).not.toContain("Réparti sur");

    const trop = await enregistrerVersement!(acteur, {
      membreId: un.id,
      montant: 6_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-tenue-trop`,
      exceptionnelleId: cree.id,
    });
    expect(trop.ok).toBe(false);
    if (!trop.ok) expect(trop.message).toMatch(/dépasse le reste dû/);

    const solde = await enregistrerVersement!(acteur, {
      membreId: un.id,
      montant: 5_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-tenue-reste`,
      exceptionnelleId: cree.id,
    });
    expect(solde.ok).toBe(true);
    if (solde.ok) {
      const recu = await prisma!.versement.findUniqueOrThrow({
        where: { id: solde.versementId },
      });
      expect(recu.texteRecu).toContain(
        `payé 10${ESPACE}000 / 10${ESPACE}000`,
      );
      expect(recu.numeroRecu).not.toBe(stocke.numeroRecu);
    }

    const deja = await enregistrerVersement!(acteur, {
      membreId: un.id,
      montant: 1_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-tenue-deja`,
      exceptionnelleId: cree.id,
    });
    expect(deja.ok).toBe(false);
    if (!deja.ok) expect(deja.message).toMatch(/déjà payé/);

    const retrait = await retirerParticipant!(cree.id, un.id);
    expect(retrait.ok).toBe(false);
    if (!retrait.ok) expect(retrait.message).toMatch(/déjà versé/);

    const intacte = await fiche(un.id);
    expect(intacte.situation).toEqual(avant.situation);
    expect(intacte.imputations).toEqual(avant.imputations);

    expect((await cloturerCotisation!(cree.id)).ok).toBe(true);
    const ferme = await enregistrerVersement!(
      { ...ACTEUR, id: deux.id },
      {
        membreId: deux.id,
        montant: 5_000,
        mode: "ESPECES",
        reference: null,
        date: DATE_MARS,
        jeton: `${JETON}-tenue-ferme`,
        exceptionnelleId: cree.id,
      },
    );
    expect(ferme.ok).toBe(false);
    if (!ferme.ok) expect(ferme.message).toMatch(/clôturée/);

    const detail = await chargerDetail!(cree.id);
    expect(detail?.cloturee).toBe(true);
    expect(detail?.attendu).toBe(30_000);
    expect(detail?.collecte).toBe(10_000);
    const paul = detail?.participants.find((participant) => participant.id === un.id);
    expect(paul?.statut).toBe("paye");
    const autre = detail?.participants.find((participant) => participant.id === deux.id);
    expect(autre?.statut).toBe("rien");
  });

  it("fige les membres actifs et laisse la collecte libre sans plafond", async () => {
    const actif = await creerMembre("4");
    const suspendu = await creerMembre("5", StatutMembre.SUSPENDU);
    const technique = await creerMembre("6", StatutMembre.ACTIF, false);

    const tous = await creerCotisation!(actif.id, {
      titre: "ZZEXC Tous",
      type: "FIXE_TOUS",
      montant: 2_000,
      objectif: null,
      dateLimite: null,
      membreIds: [],
    });
    expect(tous.ok).toBe(true);
    if (!tous.ok) return;
    const detailTous = await chargerDetail!(tous.id);
    const inscrits = new Set(detailTous?.participants.map((participant) => participant.id));
    expect(inscrits.has(actif.id)).toBe(true);
    expect(inscrits.has(suspendu.id)).toBe(false);
    expect(inscrits.has(technique.id)).toBe(false);

    const libre = await creerCotisation!(actif.id, {
      titre: "ZZEXC Libre",
      type: "LIBRE",
      montant: null,
      objectif: 20_000,
      dateLimite: null,
      membreIds: [actif.id],
    });
    expect(libre.ok).toBe(true);
    if (!libre.ok) return;
    expect((await ajouterParticipant!(libre.id, actif.id)).ok).toBe(true);
    const acteur = { ...ACTEUR, id: actif.id };
    const premier = await enregistrerVersement!(acteur, {
      membreId: actif.id,
      montant: 7_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-libre-1`,
      exceptionnelleId: libre.id,
    });
    const second = await enregistrerVersement!(acteur, {
      membreId: actif.id,
      montant: 8_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-libre-2`,
      exceptionnelleId: libre.id,
    });
    expect(premier.ok && second.ok).toBe(true);
    if (!second.ok) return;
    const recu = await prisma!.versement.findUniqueOrThrow({
      where: { id: second.versementId },
    });
    expect(recu.texteRecu).toContain(`Pour : ZZEXC Libre — payé 15${ESPACE}000`);
    expect(recu.texteRecu).not.toMatch(/payé 15\u00A0000 \//);
    const liste = await listerCotisations!();
    const ligne = liste.find((item) => item.titre === "ZZEXC Libre");
    expect(ligne?.collecte).toBe(15_000);
    expect(ligne?.attendu).toBe(20_000);
    expect(ligne?.pourcent).toBe(75);

    const autre = await creerMembre("7");
    expect((await ajouterParticipant!(libre.id, autre.id)).ok).toBe(true);
    expect((await retirerParticipant!(libre.id, autre.id)).ok).toBe(true);
    const hors = await enregistrerVersement!(acteur, {
      membreId: autre.id,
      montant: 1_000,
      mode: "ESPECES",
      reference: null,
      date: DATE_MARS,
      jeton: `${JETON}-libre-hors`,
      exceptionnelleId: libre.id,
    });
    expect(hors.ok).toBe(false);
    if (!hors.ok) expect(hors.message).toMatch(/ne participe pas/);
  });
});
