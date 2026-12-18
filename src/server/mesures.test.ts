import { readFileSync } from "node:fs";
import { Role, StatutMembre, TypeMesure } from "@prisma/client";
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
    // Pas de fichier .env
  }
}

chargerEnv();

const modules = process.env.DATABASE_URL
  ? await Promise.all([
      import("@/lib/auth/pin"),
      import("@/lib/db"),
      import("@/server/mesures"),
    ])
  : null;

const hacherPin = modules?.[0].hacherPin;
const prisma = modules?.[1].prisma;
const ajouterMesure = modules?.[2].ajouterMesure;
const chargerCarnetMesures = modules?.[2].chargerCarnetMesures;
const retirerMesure = modules?.[2].retirerMesure;

async function nettoyer() {
  if (!prisma) return;
  const membres = await prisma.membre.findMany({
    where: { nom: { startsWith: "ZZMES" } },
    select: { id: true },
  });
  const ids = membres.map((membre) => membre.id);
  if (ids.length > 0) {
    await prisma.mesure.deleteMany({ where: { membreId: { in: ids } } });
    await prisma.session.deleteMany({ where: { membreId: { in: ids } } });
    await prisma.membre.deleteMany({ where: { id: { in: ids } } });
  }
}

const describeDb = modules ? describe : describe.skip;

describeDb("mesures personnelles", () => {
  beforeAll(async () => {
    await nettoyer();
  });

  afterAll(async () => {
    await nettoyer();
    await prisma?.$disconnect();
  });

  it("ajoute, liste et retire uniquement pour le propriétaire", async () => {
    if (!hacherPin || !prisma || !ajouterMesure || !chargerCarnetMesures || !retirerMesure) {
      throw new Error("Modules indisponibles");
    }

    const pinHash = await hacherPin("1234");
    const alice = await prisma.membre.create({
      data: {
        nom: "ZZMESAlice",
        prenom: "Test",
        telephone: "+237690000101",
        dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
        pinHash,
        roles: [Role.MEMBRE],
        statut: StatutMembre.ACTIF,
        moisAdhesion: new Date("2027-01-01T00:00:00.000Z"),
      },
    });
    const bob = await prisma.membre.create({
      data: {
        nom: "ZZMESBob",
        prenom: "Test",
        telephone: "+237690000102",
        dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
        pinHash,
        roles: [Role.MEMBRE],
        statut: StatutMembre.ACTIF,
        moisAdhesion: new Date("2027-01-01T00:00:00.000Z"),
      },
    });

    const ajoutee = await ajouterMesure(alice.id, {
      type: TypeMesure.POIDS,
      valeur: 720,
      datePrise: new Date("2026-12-10T00:00:00.000Z"),
      note: null,
    });
    await ajouterMesure(alice.id, {
      type: TypeMesure.POIDS,
      valeur: 715,
      datePrise: new Date("2026-12-18T00:00:00.000Z"),
      note: "soir",
    });

    const carnet = await chargerCarnetMesures(alice.id, TypeMesure.POIDS);
    expect(carnet.mesures).toHaveLength(2);
    expect(carnet.derniere?.valeur).toBe(715);
    expect(carnet.variation).toBe("−0,5\u00A0kg");
    expect(carnet.textePartage).toContain("Mes mesures (poids)");

    const carnetBob = await chargerCarnetMesures(bob.id, TypeMesure.POIDS);
    expect(carnetBob.mesures).toHaveLength(0);

    const refus = await retirerMesure(bob.id, ajoutee.id);
    expect(refus.ok).toBe(false);

    const ok = await retirerMesure(alice.id, ajoutee.id);
    expect(ok.ok).toBe(true);
    const apres = await chargerCarnetMesures(alice.id, TypeMesure.POIDS);
    expect(apres.mesures).toHaveLength(1);
  });
});
