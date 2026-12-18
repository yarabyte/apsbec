import type { TypeMesure } from "@prisma/client";

import { formatDate } from "@/lib/dates";
import {
  LIBELLES_TYPE,
  formaterValeur,
  libelleVariation,
} from "@/lib/mesures/unites";

export type LignePartageMesure = {
  date: Date;
  valeur: number;
};

/** Résumé texte pour partage WhatsApp volontaire (du plus récent au plus ancien). */
export function textePartageMesures(
  type: TypeMesure,
  lignes: readonly LignePartageMesure[],
  nomAssociation = "APSBEC",
): string {
  const libelle = LIBELLES_TYPE[type].toLowerCase();
  const entete = [`*${nomAssociation} — Mes mesures (${libelle})*`];

  if (lignes.length === 0) {
    return [...entete, "", "_Aucune mesure._"].join("\n");
  }

  const corps = lignes.map(
    (ligne) => `${formatDate(ligne.date)} : ${formaterValeur(type, ligne.valeur)}`,
  );

  const morceaux = [...entete, "", ...corps];

  if (lignes.length >= 2) {
    const recente = lignes[0]!;
    const ancienne = lignes[lignes.length - 1]!;
    morceaux.push(
      "",
      `_Évolution : ${libelleVariation(type, recente.valeur, ancienne.valeur)}_`,
    );
  }

  return morceaux.join("\n");
}
