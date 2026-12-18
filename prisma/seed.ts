import { hash } from "@node-rs/argon2";
import {
  PrismaClient,
  Role,
  StatutMembre,
  TarifType,
} from "@prisma/client";
import { normalizePhone } from "../src/lib/phone";

const prisma = new PrismaClient();

const PREMIER_JANVIER_2027 = new Date("2027-01-01T00:00:00.000Z");

const CATEGORIES = [
  "Matériel sportif",
  "Location terrain",
  "Transport",
  "Rafraîchissements",
  "Communication",
  "Événement",
  "Divers",
] as const;

const TARIFS = [
  { type: TarifType.INSCRIPTION, montant: 5000 },
  { type: TarifType.MENSUALITE, montant: 2000 },
] as const;

function variableRequise(nom: string): string {
  const valeur = process.env[nom]?.trim();
  if (!valeur) {
    throw new Error(`Variable d'environnement manquante : ${nom}.`);
  }
  return valeur;
}

async function main() {
  const telephone = normalizePhone(variableRequise("SEED_ADMIN_PHONE"));
  const pin = variableRequise("SEED_ADMIN_PIN");
  // argon2id est l'algorithme par défaut de @node-rs/argon2.
  const pinHash = await hash(pin);
  if (!pinHash.startsWith("$argon2id$")) {
    throw new Error("Le hachage du PIN doit utiliser argon2id.");
  }
  const pinLongueur = pin.length;
  const pinAChanger = pinLongueur < 6;

  await prisma.$transaction(async (tx) => {
    await tx.reglages.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });

    const admin = await tx.membre.upsert({
      where: { telephone },
      update: {
        pinHash,
        pinLongueur,
        pinAChanger,
        roles: [Role.ADMIN, Role.TRESORIER, Role.MEMBRE],
        statut: StatutMembre.ACTIF,
        moisAdhesion: PREMIER_JANVIER_2027,
      },
      create: {
        nom: "APSBEC",
        prenom: "Admin",
        telephone,
        dateNaissance: new Date("1990-01-01T00:00:00.000Z"),
        pinHash,
        pinLongueur,
        pinAChanger,
        roles: [Role.ADMIN, Role.TRESORIER, Role.MEMBRE],
        statut: StatutMembre.ACTIF,
        moisAdhesion: PREMIER_JANVIER_2027,
        cotisant: true,
      },
    });

    for (const tarif of TARIFS) {
      await tx.tarif.upsert({
        where: {
          type_dateEffet: {
            type: tarif.type,
            dateEffet: PREMIER_JANVIER_2027,
          },
        },
        update: {},
        create: {
          type: tarif.type,
          montant: tarif.montant,
          dateEffet: PREMIER_JANVIER_2027,
          createdById: admin.id,
        },
      });
    }

    for (const nom of CATEGORIES) {
      await tx.categorieDepense.upsert({
        where: { nom },
        update: {},
        create: { nom },
      });
    }
  });
}

main()
  .then(() => {
    console.log("Seed terminé.");
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
