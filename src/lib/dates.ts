import { isValid } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

const FUSEAU = "Africa/Douala";

const MOIS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
] as const;

function assertDate(date: Date): void {
  if (!(date instanceof Date) || !isValid(date)) {
    throw new Error("Date invalide.");
  }
}

function parties(date: Date): { annee: number; mois: number; jour: number } {
  assertDate(date);
  const texte = formatInTimeZone(date, FUSEAU, "yyyy-MM-dd");
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texte);
  if (!correspondance) {
    throw new Error("Date invalide.");
  }

  return {
    annee: Number(correspondance[1]),
    mois: Number(correspondance[2]),
    jour: Number(correspondance[3]),
  };
}

/** Date civile de Douala, à minuit UTC, pour coller aux colonnes @db.Date. */
function dateCivile(annee: number, mois: number, jour: number): Date {
  return new Date(Date.UTC(annee, mois - 1, jour));
}

function joursDansMois(annee: number, mois: number): number {
  return new Date(Date.UTC(annee, mois, 0)).getUTCDate();
}

export function todayDouala(): Date {
  const forcee = process.env.APSBEC_DATE_REF;
  if (forcee) {
    const date = parseIsoDate(forcee);
    if (date) return date;
  }
  const { annee, mois, jour } = parties(new Date());
  return dateCivile(annee, mois, jour);
}

export function firstOfMonth(date: Date): Date {
  const { annee, mois } = parties(date);
  return dateCivile(annee, mois, 1);
}

export function addMonths(date: Date, nombre: number): Date {
  if (!Number.isInteger(nombre)) {
    throw new Error("Le nombre de mois doit être un entier.");
  }

  const { annee, mois, jour } = parties(date);
  const index = annee * 12 + (mois - 1) + nombre;
  const anneeCible = Math.floor(index / 12);
  const moisCible = index - anneeCible * 12 + 1;
  const jourCible = Math.min(jour, joursDansMois(anneeCible, moisCible));

  return dateCivile(anneeCible, moisCible, jourCible);
}

export function monthKey(date: Date): string {
  const { annee, mois } = parties(date);
  return `${annee.toString().padStart(4, "0")}-${mois.toString().padStart(2, "0")}`;
}

export function moisLabel(date: Date): string {
  const { annee, mois } = parties(date);
  return `${MOIS[mois - 1]} ${annee}`;
}

export function formatDate(date: Date): string {
  const { annee, mois, jour } = parties(date);
  const jj = jour.toString().padStart(2, "0");
  const mm = mois.toString().padStart(2, "0");
  return `${jj}/${mm}/${annee}`;
}

/** Date et heure de Douala : JJ/MM/AAAA HH:mm. */
export function formatDateHeure(date: Date): string {
  assertDate(date);
  return formatInTimeZone(date, FUSEAU, "dd/MM/yyyy HH:mm");
}

export function toIsoDate(date: Date): string {
  const { annee, mois, jour } = parties(date);
  const aaaa = annee.toString().padStart(4, "0");
  const mm = mois.toString().padStart(2, "0");
  const jj = jour.toString().padStart(2, "0");
  return `${aaaa}-${mm}-${jj}`;
}

/** `AAAA-MM-JJ` en date civile, ou null si le jour n'existe pas. */
export function parseIsoDate(valeur: string): Date | null {
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
  if (!correspondance?.[1] || !correspondance[2] || !correspondance[3]) {
    return null;
  }

  const annee = Number(correspondance[1]);
  const mois = Number(correspondance[2]);
  const jour = Number(correspondance[3]);
  if (mois < 1 || mois > 12 || jour < 1) return null;

  const date = dateCivile(annee, mois, jour);
  const relue = parties(date);
  if (relue.annee !== annee || relue.mois !== mois || relue.jour !== jour) {
    return null;
  }
  return date;
}

export function addDays(date: Date, jours: number): Date {
  if (!Number.isInteger(jours)) {
    throw new Error("Le nombre de jours doit être un entier.");
  }

  const { annee, mois, jour } = parties(date);
  const utc = new Date(Date.UTC(annee, mois - 1, jour + jours));
  return dateCivile(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
}
