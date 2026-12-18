import { readFileSync } from "node:fs";
import {
  ModePaiement,
  Role,
  StatutMembre,
  TarifType,
  VersementType,
} from "@prisma/client";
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
      import("@/server/journal"),
      import("@/server/ledger-service"),
      import("@/server/reglages"),
    ])
  : null;

const prisma = modules?.[0].prisma;
const chargerJournal = modules?.[1].chargerJournal;
const recalculerMembre = modules?.[2].recalculerMembre;
const ajouterTarif = modules?.[3].ajouterTarif;
const modifierRole = modules?.[3].modifierRole;

const PREFIXE = "+23781912";
const MOIS_ADHESION = new Date("2027-01-01T00:00:00.000Z");
const MOIS_PROCHAIN = new Date("2099-01-01T00:00:00.000Z");
const AUJOURDHUI = new Date("2098-12-15T00:00:00.000Z");

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: { telephone: { startsWith: PREFIXE } },
    select: { id: true },
  });
  const ids = membres.map((membre) => membre.id);
  if (ids.length > 0) {
    await prisma.imputation.deleteMany({ where: { membreId: { in: ids } } });
    await prisma.versement.deleteMany({ where: { membreId: { in: ids } } });
    await prisma.participationExceptionnelle.deleteMany({
      where: { membreId: { in: ids } },
    });
    await prisma.session.deleteMany({ where: { membreId: { in: ids } } });
    await prisma.journalAudit.deleteMany({
      where: { OR: [{ acteurId: { in: ids } }, { entiteId: { in: ids } }] },
    });
    await prisma.tarif.deleteMany({ where: { createdById: { in: ids } } });
    await prisma.membre.deleteMany({ where: { id: { in: ids } } });
  }
  const restes = await prisma.tarif.findMany({
    where: {
      type: TarifType.MENSUALITE,
      dateEffet: MOIS_PROCHAIN,
      montant: 2500,
    },
    select: { id: true, createdById: true },
  });
  for (const tarif of restes) {
    const auteur = await prisma.membre.findUnique({
      where: { id: tarif.createdById },
      select: { telephone: true },
    });
    if (!auteur || auteur.telephone.startsWith(PREFIXE)) {
      await prisma.tarif.delete({ where: { id: tarif.id } });
    }
  }
  await prisma.journalAudit.deleteMany({ where: { action: "TEST_P12_VOLUME" } });
}

async function assurerReferentiel() {
  if (!prisma) return;
  await prisma.reglages.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  const auteur = await prisma.membre.findFirst({ select: { id: true } });
  for (const tarif of [
    { type: TarifType.INSCRIPTION, montant: 5000 },
    { type: TarifType.MENSUALITE, montant: 2000 },
  ]) {
    await prisma.tarif.upsert({
      where: {
        type_dateEffet: { type: tarif.type, dateEffet: MOIS_ADHESION },
      },
      update: {},
      create: {
        type: tarif.type,
        montant: tarif.montant,
        dateEffet: MOIS_ADHESION,
        createdById: auteur?.id ?? "test-p12",
      },
    });
  }
}

function donnees(suffixe: string, roles: Role[], pinLongueur: number | null) {
  return {
    nom: "ZZP12",
    prenom: `Cas${suffixe}`,
    telephone: `${PREFIXE}${suffixe}`,
    dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
    pinHash: "test",
    pinLongueur,
    roles,
    cotisant: true,
    statut: StatutMembre.SUSPENDU,
    dateDemande: MOIS_ADHESION,
    moisAdhesion: MOIS_ADHESION,
  };
}

describe.skipIf(!prisma)("réglages", () => {
  beforeAll(async () => {
    await nettoyer();
    await assurerReferentiel();
  });

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("laisse les montants déjà passés inchangés après une mensualité à 2 500", async () => {
    const membre = await prisma!.membre.create({
      data: donnees("001", [Role.MEMBRE], 4),
    });
    const versement = await prisma!.versement.create({
      data: {
        membreId: membre.id,
        type: VersementType.COTISATION,
        montant: 9000,
        mode: ModePaiement.ESPECES,
        date: new Date("2027-03-05T00:00:00.000Z"),
        numeroRecu: `P12-${membre.id}`,
        texteRecu: "test",
        saisiParId: membre.id,
      },
    });
    await prisma!.$transaction(async (tx) => {
      await recalculerMembre!(membre.id, tx);
    });
    const avant = await prisma!.imputation.findMany({
      where: { versementId: versement.id },
      orderBy: [{ echeance: "asc" }, { mois: "asc" }],
    });
    expect(avant.length).toBeGreaterThan(0);
    expect(avant.every((ligne) => ligne.montant !== 2500)).toBe(true);

    const resultat = await ajouterTarif!(
      membre.id,
      { type: "MENSUALITE", montant: 2500, dateEffet: MOIS_PROCHAIN },
      AUJOURDHUI,
      { ids: [membre.id] },
    );
    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(resultat.message).toMatch(/^Recalcul terminé : 1 membre en /);
    }

    const apres = await prisma!.imputation.findMany({
      where: { versementId: versement.id },
      orderBy: [{ echeance: "asc" }, { mois: "asc" }],
    });
    expect(
      apres.map((ligne) => ({
        echeance: ligne.echeance,
        annee: ligne.annee,
        mois: ligne.mois,
        montant: ligne.montant,
      })),
    ).toEqual(
      avant.map((ligne) => ({
        echeance: ligne.echeance,
        annee: ligne.annee,
        mois: ligne.mois,
        montant: ligne.montant,
      })),
    );
  });

  it("force un PIN à 6 chiffres seulement quand le code est trop court", async () => {
    const admin = await prisma!.membre.create({
      data: donnees("002", [Role.ADMIN, Role.MEMBRE], 6),
    });
    const court = await prisma!.membre.create({
      data: donnees("003", [Role.MEMBRE], 4),
    });
    const long = await prisma!.membre.create({
      data: donnees("004", [Role.MEMBRE], 6),
    });
    const inconnu = await prisma!.membre.create({
      data: donnees("005", [Role.MEMBRE], null),
    });

    const tresorier = await modifierRole!(admin.id, court.id, "TRESORIER", true);
    expect(tresorier.ok).toBe(true);
    if (tresorier.ok) expect(tresorier.message).toMatch(/6 chiffres/);
    expect(
      (
        await prisma!.membre.findUniqueOrThrow({
          where: { id: court.id },
          select: { pinAChanger: true, roles: true },
        })
      ).pinAChanger,
    ).toBe(true);

    const president = await modifierRole!(admin.id, long.id, "PRESIDENT", true);
    expect(president.ok).toBe(true);
    if (president.ok) expect(president.message).toBe("Rôle attribué.");
    expect(
      (
        await prisma!.membre.findUniqueOrThrow({
          where: { id: long.id },
          select: { pinAChanger: true },
        })
      ).pinAChanger,
    ).toBe(false);

    await modifierRole!(admin.id, inconnu.id, "ADMIN", true);
    expect(
      (
        await prisma!.membre.findUniqueOrThrow({
          where: { id: inconnu.id },
          select: { pinAChanger: true },
        })
      ).pinAChanger,
    ).toBe(true);
  });

  it("met cotisant à false pour un coach et le restaure au retrait", async () => {
    const admin = await prisma!.membre.create({
      data: donnees("010", [Role.ADMIN, Role.MEMBRE], 6),
    });
    const coach = await prisma!.membre.create({
      data: donnees("011", [Role.MEMBRE], 4),
    });

    const attribution = await modifierRole!(admin.id, coach.id, "COACH", true);
    expect(attribution.ok).toBe(true);
    if (attribution.ok) expect(attribution.message).toBe("Rôle attribué.");

    const apresAttribution = await prisma!.membre.findUniqueOrThrow({
      where: { id: coach.id },
      select: { cotisant: true, roles: true },
    });
    expect(apresAttribution.cotisant).toBe(false);
    expect(apresAttribution.roles).toEqual(
      expect.arrayContaining([Role.COACH, Role.MEMBRE]),
    );

    const retrait = await modifierRole!(admin.id, coach.id, "COACH", false);
    expect(retrait.ok).toBe(true);
    if (retrait.ok) expect(retrait.message).toBe("Rôle retiré.");

    const apresRetrait = await prisma!.membre.findUniqueOrThrow({
      where: { id: coach.id },
      select: { cotisant: true, roles: true },
    });
    expect(apresRetrait.cotisant).toBe(true);
    expect(apresRetrait.roles).toEqual([Role.MEMBRE]);
  });

  it("refuse de retirer le dernier administrateur", async () => {
    const gardien = await prisma!.membre.create({
      data: donnees("006", [Role.ADMIN, Role.MEMBRE], 6),
    });
    const autres = await prisma!.membre.findMany({
      where: { id: { not: gardien.id }, roles: { has: Role.ADMIN } },
      select: { id: true, roles: true },
    });
    try {
      for (const autre of autres) {
        await prisma!.membre.update({
          where: { id: autre.id },
          data: { roles: autre.roles.filter((role) => role !== Role.ADMIN) },
        });
      }
      const refus = await modifierRole!(gardien.id, gardien.id, "ADMIN", false);
      expect(refus.ok).toBe(false);
      if (!refus.ok) expect(refus.message).toMatch(/administrateur/);
      const relu = await prisma!.membre.findUniqueOrThrow({
        where: { id: gardien.id },
        select: { roles: true },
      });
      expect(relu.roles).toContain(Role.ADMIN);
    } finally {
      for (const autre of autres) {
        await prisma!.membre.update({
          where: { id: autre.id },
          data: { roles: autre.roles },
        });
      }
    }
  });

  it("page le journal par 50, du plus récent au plus ancien", async () => {
    const acteur = await prisma!.membre.create({
      data: {
        ...donnees("007", [Role.MEMBRE], 4),
        prenom: "Zzjournalunique",
      },
    });
    await prisma!.journalAudit.createMany({
      data: Array.from({ length: 51 }, (_, index) => ({
        acteurId: acteur.id,
        action: "TEST_P12_VOLUME",
        entite: "Test",
        entiteId: `p12-${index.toString().padStart(2, "0")}`,
        createdAt: new Date(Date.UTC(2027, 0, 1, 0, index, 0)),
      })),
    });

    const page1 = await chargerJournal!({ action: "", q: "Zzjournalunique", page: "1" });
    const page2 = await chargerJournal!({ action: "", q: "Zzjournalunique", page: "2" });
    expect(page1.total).toBe(51);
    expect(page1.lignes).toHaveLength(50);
    expect(page2.lignes).toHaveLength(1);
    expect(page1.lignes[0]?.action).toBe("TEST_P12_VOLUME");
    expect(page1.lignes[0]!.quand > page1.lignes[49]!.quand).toBe(true);
    expect(page1.lignes[49]!.quand > page2.lignes[0]!.quand).toBe(true);
  });
});
