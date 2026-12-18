import { readFileSync } from "node:fs";
import {
  ModePaiement,
  Role,
  StatutMembre,
  VersementType,
} from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { verifierPin } from "@/lib/auth/pin";
import { monthKey } from "@/lib/dates";
import { etat } from "@/lib/ledger";
import {
  inscriptionDue,
  libelleSituation,
  valeurInscription,
} from "@/lib/membres/textes";
import { formatFCFA } from "@/lib/money";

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
      import("@/server/statuts-membre"),
      import("@/server/ledger-service"),
    ])
  : null;

const prisma = modules?.[0].prisma;
const statuts = modules?.[1];
const chargerEntreeLedger = modules?.[2].chargerEntreeLedger;

const JUILLET = new Date("2027-07-15T00:00:00.000Z");
const JANVIER = new Date("2027-01-01T00:00:00.000Z");
const ADHESION = new Date("2026-06-01T00:00:00.000Z");

let sequence = 0;

function telephone(): string {
  sequence += 1;
  return `+23782${String(sequence).padStart(7, "0")}`;
}

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: { nom: { startsWith: "ZZP7" } },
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
  await prisma.journalAudit.deleteMany({
    where: { OR: [{ entiteId: { in: ids } }, { acteurId: { in: ids } }] },
  });
  await prisma.membre.deleteMany({ where: { id: { in: ids } } });
}

async function creer(
  suffixe: string,
  roles: Role[] = [Role.MEMBRE],
) {
  if (!prisma) throw new Error("Base indisponible.");
  return prisma.membre.create({
    data: {
      nom: `ZZP7${suffixe}`,
      prenom: "Cas",
      telephone: telephone(),
      dateNaissance: new Date("1990-03-15T00:00:00.000Z"),
      pinHash: "test",
      roles,
      statut: StatutMembre.ACTIF,
      dateDemande: ADHESION,
      moisAdhesion: JANVIER,
    },
  });
}

describe.skipIf(!prisma || !statuts)("statuts d'un membre", () => {
  beforeAll(async () => {
    await nettoyer();
    await prisma!.reglages.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
  });

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("cas D — suspension ouverte en janvier, reprise le 15 juillet", async () => {
    const acteur = await creer("ACT", [Role.TRESORIER]);
    const membre = await creer("CASD");
    await statuts!.suspendreMembre(acteur.id, {
      membreId: membre.id,
      moisDebut: JANVIER,
      moisFin: null,
      motif: "Absence prolongée",
    });
    await statuts!.reactiverMembre(acteur.id, membre.id, JUILLET);

    const relu = await prisma!.membre.findUniqueOrThrow({
      where: { id: membre.id },
      include: { suspensions: true },
    });
    expect(relu.statut).toBe(StatutMembre.ACTIF);
    expect(relu.suspensions).toHaveLength(1);
    expect(relu.suspensions[0] && monthKey(relu.suspensions[0].moisFin!)).toBe(
      "2027-06",
    );

    const situation = etat({
      ...(await chargerEntreeLedger!(membre.id)),
      dateRef: JUILLET,
    });
    expect(situation.montantDu).toBe(7_000);
    expect(situation.retardMois).toBe(1);
    expect(situation.pastille).toBe("ALERTE");
    expect(formatFCFA(situation.montantDu)).toBe("7\u00A0000\u00A0FCFA");
    expect(libelleSituation(situation)).toBe("1 mois de retard");
    expect(
      valeurInscription(
        inscriptionDue(situation.grille),
        situation.inscriptionAnneePayee,
      ),
    ).toBe("Non payée");
    for (let mois = 1; mois <= 6; mois += 1) {
      expect(situation.grille[mois - 1]?.statut).toBe("SUSPENDU");
    }
    expect(situation.grille[6]?.statut).toBe("EN_RETARD");
    expect(situation.grille[7]?.statut).toBe("FUTUR");

    const audit = await prisma!.journalAudit.findFirst({
      where: { entiteId: membre.id, action: "MEMBRE_REACTIVE" },
    });
    expect(audit).not.toBeNull();
  });

  it("refuse une suspension qui chevauche la précédente", async () => {
    const acteur = await creer("ACT2", [Role.ADMIN]);
    const membre = await creer("CHEV");
    await statuts!.suspendreMembre(acteur.id, {
      membreId: membre.id,
      moisDebut: JANVIER,
      moisFin: new Date("2027-06-01T00:00:00.000Z"),
      motif: "Première absence",
    });
    await expect(
      statuts!.suspendreMembre(acteur.id, {
        membreId: membre.id,
        moisDebut: new Date("2027-03-01T00:00:00.000Z"),
        moisFin: new Date("2027-04-01T00:00:00.000Z"),
        motif: "Deuxième absence",
      }),
    ).rejects.toThrow(/chevauche/);
    expect(
      await prisma!.suspension.count({ where: { membreId: membre.id } }),
    ).toBe(1);
    const relu = await prisma!.membre.findUniqueOrThrow({
      where: { id: membre.id },
    });
    expect(relu.statut).toBe(StatutMembre.SUSPENDU);
  });

  it("verrouille le solde dès le premier versement, sauf déverrouillage admin", async () => {
    const tresorier = await creer("TRES", [Role.TRESORIER]);
    const admin = await creer("ADM", [Role.ADMIN]);
    const membre = await creer("SOLDE");
    await statuts!.enregistrerSoldeOuverture(tresorier.id, {
      membreId: membre.id,
      montant: 6_000,
      motif: "",
    });
    expect(
      (
        await prisma!.membre.findUniqueOrThrow({ where: { id: membre.id } })
      ).soldeOuverture,
    ).toBe(6_000);

    await prisma!.versement.create({
      data: {
        membreId: membre.id,
        type: VersementType.COTISATION,
        montant: 2_000,
        mode: ModePaiement.ESPECES,
        date: JUILLET,
        numeroRecu: `ZZP7-${membre.id}`,
        texteRecu: "test",
        saisiParId: tresorier.id,
      },
    });

    await expect(
      statuts!.enregistrerSoldeOuverture(tresorier.id, {
        membreId: membre.id,
        montant: 1_000,
        motif: "Correction du solde initial",
      }),
    ).rejects.toThrow(/verrouillé/);

    await expect(
      statuts!.enregistrerSoldeOuverture(admin.id, {
        membreId: membre.id,
        montant: -2_000,
        motif: "court",
      }),
    ).rejects.toThrow(/motif/);

    await statuts!.enregistrerSoldeOuverture(admin.id, {
      membreId: membre.id,
      montant: -2_000,
      motif: "Correction du solde initial",
    });
    expect(
      (
        await prisma!.membre.findUniqueOrThrow({ where: { id: membre.id } })
      ).soldeOuverture,
    ).toBe(-2_000);
    const audit = await prisma!.journalAudit.findFirst({
      where: {
        entiteId: membre.id,
        action: "SOLDE_OUVERTURE_DEVERROUILLE",
      },
    });
    expect(audit?.details).toMatchObject({
      avant: 6_000,
      apres: -2_000,
      motif: "Correction du solde initial",
    });
  });

  it("affiche le PIN une fois, sans l'écrire dans l'audit", async () => {
    const admin = await creer("ADMP", [Role.ADMIN]);
    const membre = await creer("PIN");
    await prisma!.membre.update({
      where: { id: membre.id },
      data: {
        echecsConnexion: 4,
        bloqueJusqua: new Date("2027-08-01T00:00:00.000Z"),
        pinAChanger: true,
        pinLongueur: 4,
      },
    });
    await prisma!.session.create({
      data: {
        id: `zzp7${membre.id}`,
        membreId: membre.id,
        expiresAt: new Date("2028-01-01T00:00:00.000Z"),
      },
    });

    const resultat = await statuts!.reinitialiserPinMembre(
      admin.id,
      membre.id,
      null,
    );
    expect(resultat.pin).toMatch(/^\d{6}$/);
    expect(resultat.texte).toContain(resultat.pin);
    expect(resultat.lien.startsWith("https://wa.me/")).toBe(true);

    const relu = await prisma!.membre.findUniqueOrThrow({
      where: { id: membre.id },
    });
    expect(await verifierPin(relu.pinHash, resultat.pin)).toBe(true);
    expect(relu.pinLongueur).toBe(6);
    expect(relu.pinAChanger).toBe(false);
    expect(relu.echecsConnexion).toBe(0);
    expect(relu.bloqueJusqua).toBeNull();
    expect(await prisma!.session.count({ where: { membreId: membre.id } })).toBe(
      0,
    );

    const audit = await prisma!.journalAudit.findFirst({
      where: { entiteId: membre.id, action: "PIN_REINITIALISE" },
    });
    expect(JSON.stringify(audit?.details ?? {})).not.toContain(resultat.pin);
  });

  it("refuse un numéro déjà utilisé et enregistre une démission", async () => {
    const admin = await creer("ADMI", [Role.ADMIN]);
    const occupe = await creer("OCC");
    const membre = await creer("ID");
    const aujourdhui = new Date("2026-12-17T00:00:00.000Z");

    await expect(
      statuts!.modifierIdentiteMembre(
        admin.id,
        {
          membreId: membre.id,
          nom: "ZZP7NOUVEAU",
          prenom: "Léa",
          telephone: occupe.telephone,
          dateNaissance: new Date("1991-02-02T00:00:00.000Z"),
        },
        aujourdhui,
      ),
    ).rejects.toThrow(/déjà utilisé/);

    await statuts!.modifierIdentiteMembre(
      admin.id,
      {
        membreId: membre.id,
        nom: "ZZP7NOUVEAU",
        prenom: "Léa",
        telephone: "+237829990001",
        dateNaissance: new Date("1991-02-02T00:00:00.000Z"),
      },
      aujourdhui,
    );
    const identite = await prisma!.membre.findUniqueOrThrow({
      where: { id: membre.id },
    });
    expect(identite.nom).toBe("ZZP7NOUVEAU");
    expect(identite.prenom).toBe("Léa");

    const dette = await statuts!.calculerDetteDemission(
      membre.id,
      new Date("2027-03-01T00:00:00.000Z"),
      JUILLET,
    );
    expect(dette).toMatch(/FCFA|Aucune dette/);

    await statuts!.demissionnerMembre(
      admin.id,
      membre.id,
      new Date("2027-03-01T00:00:00.000Z"),
      JUILLET,
    );
    const demis = await prisma!.membre.findUniqueOrThrow({
      where: { id: membre.id },
    });
    expect(demis.statut).toBe(StatutMembre.DEMISSIONNAIRE);
    expect(demis.moisDemission && monthKey(demis.moisDemission)).toBe("2027-03");
    await expect(
      statuts!.suspendreMembre(admin.id, {
        membreId: membre.id,
        moisDebut: new Date("2027-04-01T00:00:00.000Z"),
        moisFin: null,
        motif: "Trop tard",
      }),
    ).rejects.toThrow(/démissionnaire/i);
  });
});
