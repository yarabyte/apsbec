import { formatInTimeZone } from "date-fns-tz";

const FUSEAU = "Africa/Douala";

export type MoisCivil = {
  annee: number;
  mois: number;
};

export function parties(date: Date): { annee: number; mois: number; jour: number } {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error("Date invalide.");
  }

  // Douala est à UTC+1, sans heure d'été. Une date stockée à minuit UTC
  // (colonnes @db.Date et dateCivile) tombe le même jour civil. Ce raccourci
  // évite un formatage de fuseau à chaque échéance.
  if (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  ) {
    return {
      annee: date.getUTCFullYear(),
      mois: date.getUTCMonth() + 1,
      jour: date.getUTCDate(),
    };
  }

  const texte = formatInTimeZone(date, FUSEAU, "yyyy-MM-dd");
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texte);
  if (!correspondance?.[1] || !correspondance[2] || !correspondance[3]) {
    throw new Error("Date invalide.");
  }

  return {
    annee: Number(correspondance[1]),
    mois: Number(correspondance[2]),
    jour: Number(correspondance[3]),
  };
}

/** Date civile de Douala, à minuit UTC, comme les colonnes @db.Date. */
export function dateCivile(annee: number, mois: number, jour: number): Date {
  return new Date(Date.UTC(annee, mois - 1, jour));
}

export function moisCivil(date: Date): MoisCivil {
  const { annee, mois } = parties(date);
  return { annee, mois };
}

export function dateDuMois(mois: MoisCivil, jour = 1): Date {
  return dateCivile(mois.annee, mois.mois, jour);
}

export function indexMois(annee: number, mois: number): number {
  return annee * 12 + mois;
}

export function comparerMois(a: MoisCivil, b: MoisCivil): number {
  return indexMois(a.annee, a.mois) - indexMois(b.annee, b.mois);
}

export function moisSuivant(mois: MoisCivil): MoisCivil {
  if (mois.mois === 12) {
    return { annee: mois.annee + 1, mois: 1 };
  }
  return { annee: mois.annee, mois: mois.mois + 1 };
}

export function cleJour(date: Date): number {
  const { annee, mois, jour } = parties(date);
  return annee * 10_000 + mois * 100 + jour;
}

export function ajouterJours(date: Date, jours: number): Date {
  const { annee, mois, jour } = parties(date);
  const utc = new Date(Date.UTC(annee, mois - 1, jour + jours));
  return dateCivile(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
}

export function estEchue(dateEchue: Date, dateRef: Date): boolean {
  return cleJour(dateEchue) <= cleJour(dateRef);
}
