/**
 * Importe d'anciens membres depuis un CSV (séparateur ;).
 *
 * Usage :
 *   npx tsx scripts/import-membres.ts chemin/membres.csv [sortie-pins.csv]
 *
 * Colonnes : nom;prenom;telephone;date_naissance;solde_ouverture
 * date_naissance : JJ/MM/AAAA ou AAAA-MM-JJ
 * solde_ouverture : entier FCFA (+ dette, - avance)
 *
 * Crée chaque membre en ACTIF, moisAdhesion 2027-01-01, PIN provisoire
 * aléatoire (fichier de sortie), puis recalcule les imputations.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { Role, StatutMembre } from "@prisma/client";

import { genererPinProvisoire, hacherPin } from "../src/lib/auth/pin";
import { parseIsoDate } from "../src/lib/dates";
import { prisma } from "../src/lib/db";
import { normalizePhone } from "../src/lib/phone";
import { recalculerMembre } from "../src/server/ledger-service";

const PREMIER_JANVIER_2027 = new Date("2027-01-01T00:00:00.000Z");
const EN_TETE = "nom;prenom;telephone;date_naissance;solde_ouverture";

type LigneCsv = {
  nom: string;
  prenom: string;
  telephone: string;
  dateNaissance: Date;
  soldeOuverture: number;
};

type PinSortie = {
  nom: string;
  prenom: string;
  telephone: string;
  pin: string;
};

function parseDateNaissance(valeur: string): Date {
  const trim = valeur.trim();
  const iso = parseIsoDate(trim);
  if (iso) return iso;

  const fr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trim);
  if (fr) {
    const date = parseIsoDate(`${fr[3]}-${fr[2]}-${fr[1]}`);
    if (date) return date;
  }

  throw new Error(`Date de naissance invalide : « ${valeur} ».`);
}

function parseSolde(valeur: string): number {
  const trim = valeur.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+$/.test(trim)) {
    throw new Error(`Solde d'ouverture invalide : « ${valeur} ».`);
  }
  return Number(trim);
}

function lireCsv(chemin: string): LigneCsv[] {
  const brut = readFileSync(chemin, "utf8").replace(/^\uFEFF/, "");
  const lignes = brut
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lignes.length === 0) {
    throw new Error("Le fichier CSV est vide.");
  }

  const debut = lignes[0]!.toLowerCase().replace(/\s/g, "");
  const corps =
    debut === EN_TETE.replace(/\s/g, "") ? lignes.slice(1) : lignes;

  return corps.map((ligne, index) => {
    const parties = ligne.split(";");
    if (parties.length !== 5) {
      throw new Error(
        `Ligne ${index + 1} : attendu 5 colonnes séparées par « ; », reçu ${parties.length}.`,
      );
    }
    const [nom, prenom, telephoneBrut, dateBrut, soldeBrut] = parties;
    return {
      nom: nom!.trim(),
      prenom: prenom!.trim(),
      telephone: normalizePhone(telephoneBrut!.trim()),
      dateNaissance: parseDateNaissance(dateBrut!),
      soldeOuverture: parseSolde(soldeBrut!),
    };
  });
}

async function importer(lignes: LigneCsv[]): Promise<PinSortie[]> {
  const pins: PinSortie[] = [];

  for (const ligne of lignes) {
    const existant = await prisma.membre.findUnique({
      where: { telephone: ligne.telephone },
      select: { id: true },
    });
    if (existant) {
      throw new Error(
        `Le numéro ${ligne.telephone} existe déjà (${ligne.nom} ${ligne.prenom}).`,
      );
    }

    const pin = genererPinProvisoire();
    const pinHash = await hacherPin(pin);

    const membre = await prisma.$transaction(async (tx) => {
      const cree = await tx.membre.create({
        data: {
          nom: ligne.nom,
          prenom: ligne.prenom,
          telephone: ligne.telephone,
          dateNaissance: ligne.dateNaissance,
          pinHash,
          pinLongueur: pin.length,
          pinAChanger: true,
          roles: [Role.MEMBRE],
          statut: StatutMembre.ACTIF,
          moisAdhesion: PREMIER_JANVIER_2027,
          soldeOuverture: ligne.soldeOuverture,
          cotisant: true,
        },
      });
      await recalculerMembre(cree.id, tx);
      return cree;
    });

    pins.push({
      nom: membre.nom,
      prenom: membre.prenom,
      telephone: membre.telephone,
      pin,
    });
  }

  return pins;
}

async function main() {
  const cheminCsv = process.argv[2];
  if (!cheminCsv) {
    console.error(
      "Usage : npx tsx scripts/import-membres.ts chemin/membres.csv [sortie-pins.csv]",
    );
    process.exit(1);
  }

  const sortie =
    process.argv[3] ??
    resolve(
      process.cwd(),
      `pins-import-${new Date().toISOString().slice(0, 10)}.csv`,
    );

  const lignes = lireCsv(resolve(cheminCsv));
  console.log(`${lignes.length} membre(s) à importer…`);

  const pins = await importer(lignes);
  const contenu = [
    "nom;prenom;telephone;pin",
    ...pins.map(
      (p) => `${p.nom};${p.prenom};${p.telephone};${p.pin}`,
    ),
  ].join("\n");

  writeFileSync(sortie, `${contenu}\n`, "utf8");
  console.log(`Import terminé. PIN provisoires : ${sortie}`);
  console.log(
    "Transmettez ce fichier aux membres de façon sécurisée, puis supprimez-le.",
  );
}

main()
  .catch((erreur) => {
    console.error(erreur instanceof Error ? erreur.message : erreur);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
