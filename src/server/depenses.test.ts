import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Role, StatutMembre } from "@prisma/client";
import sharp from "sharp";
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
      import("@/lib/dates"),
      import("@/lib/db"),
      import("@/server/caisse"),
      import("@/server/depenses"),
      import("@/server/justificatif"),
    ])
  : null;

const todayDouala = modules?.[0].todayDouala;
const prisma = modules?.[1].prisma;
const chargerCaisse = modules?.[2].chargerCaisse;
const deciderDepense = modules?.[3].deciderDepense;
const enregistrerDepense = modules?.[3].enregistrerDepense;
const preparerJustificatif = modules?.[4].preparerJustificatif;

let dossier = "";
const uploadPrecedent = process.env.UPLOAD_DIR;

describe.skipIf(!modules)("dépenses et solde", () => {
  const ids: string[] = [];
  let categorieId = "";
  let auteurId = "";
  let presidentId = "";

  beforeAll(async () => {
    dossier = mkdtempSync(path.join(tmpdir(), "apsbec-justificatifs-"));
    process.env.UPLOAD_DIR = dossier;
    await prisma!.reglages.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
    const categorie = await prisma!.categorieDepense.create({
      data: { nom: `ZZDEP ${Date.now()}` },
    });
    categorieId = categorie.id;
    const auteur = await prisma!.membre.create({
      data: membre("1", [Role.TRESORIER, Role.PRESIDENT]),
    });
    const president = await prisma!.membre.create({
      data: membre("2", [Role.PRESIDENT]),
    });
    auteurId = auteur.id;
    presidentId = president.id;
  });

  afterAll(async () => {
    if (prisma && ids.length > 0) {
      await prisma.journalAudit.deleteMany({ where: { entiteId: { in: ids } } });
      await prisma.depense.deleteMany({ where: { id: { in: ids } } });
    }
    if (prisma && categorieId) {
      await prisma.depense.deleteMany({ where: { categorieId } });
      await prisma.categorieDepense.deleteMany({ where: { id: categorieId } });
    }
    if (prisma && (auteurId || presidentId)) {
      await prisma.journalAudit.deleteMany({
        where: { acteurId: { in: [auteurId, presidentId].filter(Boolean) } },
      });
      await prisma.membre.deleteMany({
        where: { id: { in: [auteurId, presidentId].filter(Boolean) } },
      });
    }
    if (uploadPrecedent === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = uploadPrecedent;
    if (dossier) rmSync(dossier, { recursive: true, force: true });
  });

  it("une dépense rejetée ne change pas le solde, une validée le diminue", async () => {
    const aujourdhui = todayDouala!();
    const avant = await chargerCaisse!(undefined, aujourdhui);
    const image = await photo();

    const rejet = await enregistrerDepense!({
      acteurId: auteurId,
      montant: 8_000,
      categorieId,
      motif: "Facture refusée",
      date: aujourdhui,
      image,
    });
    expect(rejet.ok).toBe(true);
    if (!rejet.ok) return;
    ids.push(rejet.id);

    const propre = await deciderDepense!({
      acteurId: auteurId,
      depenseId: rejet.id,
      decision: "REJETEE",
      motifRejet: "Je ne peux pas décider de ma saisie",
    });
    expect(propre.ok).toBe(false);

    const refuse = await deciderDepense!({
      acteurId: presidentId,
      depenseId: rejet.id,
      decision: "REJETEE",
      motifRejet: "Justificatif illisible",
    });
    expect(refuse.ok).toBe(true);

    const apresRejet = await chargerCaisse!(undefined, aujourdhui);
    expect(apresRejet.totalDepensesValidees).toBe(avant.totalDepensesValidees);
    expect(apresRejet.solde - apresRejet.totalVersements).toBe(
      avant.solde - avant.totalVersements,
    );
    expect(apresRejet.depenses.find((ligne) => ligne.id === rejet.id)?.statut).toBe(
      "REJETEE",
    );
    expect(apresRejet.sortiesMois).toBe(
      apresRejet.depenses
        .filter((ligne) => ligne.statut === "VALIDEE")
        .reduce((somme, ligne) => somme + ligne.montant, 0),
    );

    const auditRejet = await prisma!.journalAudit.findFirst({
      where: { entiteId: rejet.id, action: "DEPENSE_REJETEE" },
    });
    expect(auditRejet?.acteurId).toBe(presidentId);

    const validee = await enregistrerDepense!({
      acteurId: auteurId,
      montant: 1_500,
      categorieId,
      motif: "Transport",
      date: aujourdhui,
      image,
    });
    expect(validee.ok).toBe(true);
    if (!validee.ok) return;
    ids.push(validee.id);

    const decision = await deciderDepense!({
      acteurId: presidentId,
      depenseId: validee.id,
      decision: "VALIDEE",
    });
    expect(decision.ok).toBe(true);

    const apres = await chargerCaisse!(undefined, aujourdhui);
    expect(apres.totalDepensesValidees).toBe(avant.totalDepensesValidees + 1_500);
    expect(
      avant.solde -
        avant.totalVersements -
        (apres.solde - apres.totalVersements),
    ).toBe(1_500);

    const stockee = await prisma!.depense.findUnique({
      where: { id: validee.id },
      select: { justificatif: true },
    });
    expect(stockee?.justificatif).toMatch(
      /^justificatifs\/\d{4}\/[a-f0-9]{32}\.jpg$/,
    );
  });

  it("stocke la photo sous 400 Ko", async () => {
    const image = await photo();
    const jpeg = await preparerJustificatif!(image);
    expect(jpeg.length).toBeLessThan(400 * 1024);
  });
});

function membre(suffixe: string, roles: Role[]) {
  return {
    nom: "ZZDEP",
    prenom: suffixe === "1" ? "Auteur" : "President",
    telephone: `+23781${randomBytes(4).toString("hex").slice(0, 6)}${suffixe}`,
    dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
    pinHash: "test",
    roles,
    cotisant: false,
    statut: StatutMembre.ACTIF,
    moisAdhesion: new Date("2027-01-01T00:00:00.000Z"),
  };
}

async function photo(): Promise<Buffer> {
  return sharp({
    create: {
      width: 80,
      height: 60,
      channels: 3,
      background: { r: 39, g: 159, b: 20 },
    },
  })
    .jpeg()
    .toBuffer();
}
