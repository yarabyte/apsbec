import {
  addMonths,
  firstOfMonth,
  moisLabel,
  parseIsoDate,
  toIsoDate,
} from "@/lib/dates-civiles";

export type TypeTarif = "INSCRIPTION" | "MENSUALITE";

export function premierJourMoisSuivant(aujourdhui: Date): Date {
  return addMonths(firstOfMonth(aujourdhui), 1);
}

/** Le 1er d'un mois qui n'a pas encore commencé. */
export function dateEffetAutorisee(date: Date, aujourdhui: Date): boolean {
  const iso = toIsoDate(date);
  if (!iso.endsWith("-01")) return false;
  if (date.getUTCFullYear() > 2100) return false;
  return iso >= toIsoDate(premierJourMoisSuivant(aujourdhui));
}

export function lireMoisEffet(valeur: string): Date | null {
  const propre = valeur.trim();
  if (/^\d{4}-\d{2}$/.test(propre)) {
    return parseIsoDate(`${propre}-01`);
  }
  const date = parseIsoDate(propre);
  if (!date || !toIsoDate(date).endsWith("-01")) return null;
  return date;
}

export function apercuTarif(type: TypeTarif, dateEffet: Date): string {
  const mois = moisLabel(dateEffet);
  if (type === "MENSUALITE") {
    return `Ce changement s'appliquera aux mensualités à partir de ${mois}.`;
  }
  return `Ce changement s'appliquera aux inscriptions à partir de ${mois}.`;
}

export type StatutTarif = "En vigueur" | "À venir" | "Passé";

export function statutTarif(
  tarif: { type: string; dateEffet: Date },
  tous: readonly { type: string; dateEffet: Date }[],
  aujourdhui: Date,
): StatutTarif {
  const debut = firstOfMonth(aujourdhui).getTime();
  if (tarif.dateEffet.getTime() > debut) return "À venir";

  const courant = tous
    .filter(
      (autre) =>
        autre.type === tarif.type && autre.dateEffet.getTime() <= debut,
    )
    .sort((a, b) => b.dateEffet.getTime() - a.dateEffet.getTime())[0];

  if (courant && courant.dateEffet.getTime() === tarif.dateEffet.getTime()) {
    return "En vigueur";
  }
  return "Passé";
}
