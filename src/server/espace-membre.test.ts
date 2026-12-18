import { readFileSync } from "node:fs";
import { Role, StatutMembre, TarifType, VersementType } from "@prisma/client";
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
      import("@/lib/auth/pin"),
      import("@/lib/db"),
      import("@/lib/espace/paiement"),
      import("@/lib/ledger"),
      import("@/lib/money"),
      import("@/server/espace-membre"),
      import("@/server/ledger-service"),
    ])
  : null;

const hacherPin = modules?.[0].hacherPin;
const verifierPin = modules?.[0].verifierPin;
const prisma = modules?.[1].prisma;
const messageReglement = modules?.[2].messageReglement;
const etat = modules?.[3].etat;
const formatFCFA = modules?.[4].formatFCFA;
const chargerEspaceSituation = modules?.[5].chargerEspaceSituation;
const listerRecus = modules?.[5].listerRecus;
const lireRecu = modules?.[5].lireRecu;
const participationsDuMembre = modules?.[5].participationsDuMembre;
const changerPinMembre = modules?.[5].changerPinMembre;
const chargerEntreeLedger = modules?.[6].chargerEntreeLedger;

const DATE_MARS = new Date("2027-03-05T00:00:00.000Z");
const DATE_JANVIER = new Date("2027-01-15T00:00:00.000Z");
const DATE_MARS_20 = new Date("2027-03-20T00:00:00.000Z");
const PREMIER_JANVIER = new Date("2027-01-01T00:00:00.000Z");
const LIMITE = new Date("2027-03-31T00:00:00.000Z");

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: { nom: { startsWith: "ZZESP" } },
    select: { id: true },
  });
  const ids = membres.map((membre) => membre.id);
  const cotisations = await prisma.cotisationExceptionnelle.findMany({
    where: { titre: { startsWith: "ZZESP" } },
    select: { id: true },
  });
  const cotisationIds = cotisations.map((cotisation) => cotisation.id);
  const versements = await prisma.versement.findMany({
    where: {
      OR: [
        { numeroRecu: { startsWith: "ZZESP-" } },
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
        createdById: "test-p11",
      },
    });
  }
}

function donneesMembre(
  suffixe: string,
  prenom: string,
  pinHash: string,
  moisAdhesion: Date | null,
) {
  return {
    nom: `ZZESP${suffixe}`,
    prenom,
    telephone: `+23781077000${suffixe}`,
    dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
    pinHash,
    roles: [Role.MEMBRE],
    cotisant: true,
    statut: StatutMembre.ACTIF,
    dateDemande: PREMIER_JANVIER,
    moisAdhesion,
  };
}

describe.skipIf(!prisma)("espace membre", () => {
  beforeAll(async () => {
    await nettoyer();
    await assurerReferentiel();
  });

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("ne mélange pas les données de deux membres", async () => {
    const alice = await prisma!.membre.create({
      data: donneesMembre("A", "Alice", "test", PREMIER_JANVIER),
    });
    const bernard = await prisma!.membre.create({
      data: donneesMembre("B", "Bernard", "test", PREMIER_JANVIER),
    });
    const sansAdhesion = await prisma!.membre.create({
      data: donneesMembre("C", "Claire", "test", null),
    });

    const tenue = await prisma!.cotisationExceptionnelle.create({
      data: {
        titre: "ZZESP tenue",
        type: "FIXE_CHOISIS",
        montant: 10_000,
        dateLimite: LIMITE,
        createdById: alice.id,
        participants: {
          create: [{ membreId: alice.id }, { membreId: bernard.id }],
        },
      },
    });
    const libre = await prisma!.cotisationExceptionnelle.create({
      data: {
        titre: "ZZESP libre",
        type: "LIBRE",
        objectif: 50_000,
        createdById: bernard.id,
        participants: { create: [{ membreId: bernard.id }] },
      },
    });

    const recuAlice = await prisma!.versement.create({
      data: {
        membreId: alice.id,
        type: VersementType.COTISATION,
        montant: 1_000,
        mode: "ESPECES",
        date: DATE_JANVIER,
        numeroRecu: "ZZESP-A-OLD",
        texteRecu: "SECRET-ALICE",
        annule: true,
        motifAnnulation: "doublon de test",
        saisiParId: alice.id,
      },
    });
    const recuAliceExc = await prisma!.versement.create({
      data: {
        membreId: alice.id,
        type: VersementType.EXCEPTIONNELLE,
        exceptionnelleId: tenue.id,
        montant: 2_000,
        mode: "ESPECES",
        date: DATE_MARS_20,
        numeroRecu: "ZZESP-A-EX",
        texteRecu: "SECRET-ALICE-EX",
        saisiParId: alice.id,
      },
    });
    const recuBernard = await prisma!.versement.create({
      data: {
        membreId: bernard.id,
        type: VersementType.COTISATION,
        montant: 20_000,
        mode: "ESPECES",
        date: DATE_MARS,
        numeroRecu: "ZZESP-B-COT",
        texteRecu: "SECRET-BERNARD",
        saisiParId: bernard.id,
      },
    });
    await prisma!.versement.create({
      data: {
        membreId: bernard.id,
        type: VersementType.EXCEPTIONNELLE,
        exceptionnelleId: tenue.id,
        montant: 7_000,
        mode: "ESPECES",
        date: DATE_MARS,
        numeroRecu: "ZZESP-B-EX",
        texteRecu: "SECRET-BERNARD-EX",
        saisiParId: bernard.id,
      },
    });
    await prisma!.versement.create({
      data: {
        membreId: bernard.id,
        type: VersementType.EXCEPTIONNELLE,
        exceptionnelleId: libre.id,
        montant: 3_000,
        mode: "ESPECES",
        date: DATE_MARS,
        numeroRecu: "ZZESP-B-LIB",
        texteRecu: "SECRET-BERNARD-LIB",
        saisiParId: bernard.id,
      },
    });

    const recus = await listerRecus!(alice.id);
    expect(recus.map((recu) => recu.id)).toEqual([
      recuAliceExc.id,
      recuAlice.id,
    ]);
    expect(recus[1]?.annule).toBe(true);
    expect(recus[1]?.motif).toBe("doublon de test");
    expect(JSON.stringify(recus)).not.toContain("SECRET-BERNARD");
    expect(JSON.stringify(recus)).not.toContain(recuBernard.id);

    expect(await lireRecu!(alice.id, recuBernard.id)).toBeNull();
    expect(await lireRecu!(bernard.id, recuAlice.id)).toBeNull();
    expect((await lireRecu!(alice.id, recuAlice.id))?.texte).toBe("SECRET-ALICE");
    expect(await lireRecu!(alice.id, "   ")).toBeNull();

    const participations = await participationsDuMembre!(alice.id);
    expect(participations).toEqual([
      expect.objectContaining({
        titre: "ZZESP tenue",
        verse: formatFCFA!(2_000),
        reste: formatFCFA!(8_000),
        statut: "Partiel",
      }),
    ]);
    const texteParticipations = JSON.stringify(participations);
    expect(texteParticipations).not.toContain("ZZESP libre");
    expect(texteParticipations).not.toContain("Bernard");
    expect(texteParticipations).not.toContain(formatFCFA!(7_000));
    expect(texteParticipations).not.toContain(formatFCFA!(3_000));

    const avant = await prisma!.reglages.findUnique({ where: { id: 1 } });
    await prisma!.reglages.update({
      where: { id: 1 },
      data: { telephoneTresorier: "+237699110011" },
    });
    try {
      const espaceAlice = await chargerEspaceSituation!(alice.id, DATE_MARS);
      const espaceBernard = await chargerEspaceSituation!(bernard.id, DATE_MARS);
      const calculAlice = etat!({
        ...(await chargerEntreeLedger!(alice.id)),
        dateRef: DATE_MARS,
      });
      expect(espaceAlice?.situation?.montantDu).toBe(
        formatFCFA!(calculAlice.montantDu),
      );
      expect(espaceAlice?.situation?.pastille).toBe(calculAlice.pastille);
      expect(espaceAlice?.situation?.grille).toHaveLength(12);
      expect(espaceAlice?.situation?.montantDu).not.toBe(
        espaceBernard?.situation?.montantDu,
      );
      expect(espaceAlice?.lienTresorier).toContain("https://wa.me/237699110011");
      const message = messageReglement!(alice.nom, alice.prenom);
      expect(espaceAlice?.lienTresorier).toContain(encodeURIComponent(message));
      expect(espaceAlice?.lienTresorier).not.toContain(
        encodeURIComponent("Bernard"),
      );
    } finally {
      await prisma!.reglages.update({
        where: { id: 1 },
        data: { telephoneTresorier: avant?.telephoneTresorier ?? null },
      });
    }

    const espaceClaire = await chargerEspaceSituation!(
      sansAdhesion.id,
      DATE_MARS,
    );
    expect(espaceClaire?.situation).toBeNull();
  });

  it("change le PIN du compte demandé et laisse l'autre intact", async () => {
    const hashAlice = await hacherPin!("1357");
    const hashBernard = await hacherPin!("8024");
    const alice = await prisma!.membre.create({
      data: donneesMembre("P", "Alice", hashAlice, PREMIER_JANVIER),
    });
    const bernard = await prisma!.membre.create({
      data: donneesMembre("Q", "Bernard", hashBernard, PREMIER_JANVIER),
    });

    const mauvais = await changerPinMembre!(alice.id, {
      ancien: "0000",
      nouveau: "2468",
    });
    expect(mauvais.ok).toBe(false);

    const identique = await changerPinMembre!(alice.id, {
      ancien: "1357",
      nouveau: "1357",
    });
    expect(identique.ok).toBe(false);

    const change = await changerPinMembre!(alice.id, {
      ancien: "1357",
      nouveau: "2468",
    });
    expect(change.ok).toBe(true);

    const reluAlice = await prisma!.membre.findUniqueOrThrow({
      where: { id: alice.id },
      select: { pinHash: true },
    });
    const reluBernard = await prisma!.membre.findUniqueOrThrow({
      where: { id: bernard.id },
      select: { pinHash: true },
    });
    expect(await verifierPin!(reluAlice.pinHash, "2468")).toBe(true);
    expect(await verifierPin!(reluAlice.pinHash, "1357")).toBe(false);
    expect(await verifierPin!(reluBernard.pinHash, "8024")).toBe(true);

    await prisma!.membre.update({
      where: { id: alice.id },
      data: {
        roles: [Role.MEMBRE, Role.TRESORIER],
        pinAChanger: true,
        pinLongueur: 4,
      },
    });
    const tropCourt = await changerPinMembre!(alice.id, {
      ancien: "2468",
      nouveau: "9753",
    });
    expect(tropCourt.ok).toBe(false);
    if (!tropCourt.ok) {
      expect(tropCourt.champs?.nouveau).toMatch(/6 chiffres/);
    }
    expect(
      await verifierPin!(
        (
          await prisma!.membre.findUniqueOrThrow({
            where: { id: alice.id },
            select: { pinHash: true },
          })
        ).pinHash,
        "2468",
      ),
    ).toBe(true);

    const long = await changerPinMembre!(alice.id, {
      ancien: "2468",
      nouveau: "975311",
    });
    expect(long.ok).toBe(true);
    const reluPin = await prisma!.membre.findUniqueOrThrow({
      where: { id: alice.id },
      select: { pinLongueur: true, pinAChanger: true },
    });
    expect(reluPin.pinLongueur).toBe(6);
    expect(reluPin.pinAChanger).toBe(false);
    expect(await verifierPin!(reluBernard.pinHash, "8024")).toBe(true);
  });
});
