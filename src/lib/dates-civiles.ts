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

function dateCivile(annee: number, mois: number, jour: number): Date {
  return new Date(Date.UTC(annee, mois - 1, jour));
}

function joursDansMois(annee: number, mois: number): number {
  return new Date(Date.UTC(annee, mois, 0)).getUTCDate();
}

/** `AAAA-MM-JJ` en date civile UTC, ou null si le jour n'existe pas. */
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
  if (
    date.getUTCFullYear() !== annee ||
    date.getUTCMonth() !== mois - 1 ||
    date.getUTCDate() !== jour
  ) {
    return null;
  }
  return date;
}

export function toIsoDate(date: Date): string {
  const annee = date.getUTCFullYear().toString().padStart(4, "0");
  const mois = (date.getUTCMonth() + 1).toString().padStart(2, "0");
  const jour = date.getUTCDate().toString().padStart(2, "0");
  return `${annee}-${mois}-${jour}`;
}

export function addDays(date: Date, jours: number): Date {
  if (!Number.isInteger(jours)) {
    throw new Error("Le nombre de jours doit être un entier.");
  }
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + jours),
  );
  return dateCivile(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate(),
  );
}

export function firstOfMonth(date: Date): Date {
  return dateCivile(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

export function addMonths(date: Date, nombre: number): Date {
  if (!Number.isInteger(nombre)) {
    throw new Error("Le nombre de mois doit être un entier.");
  }
  const index = date.getUTCFullYear() * 12 + date.getUTCMonth() + nombre;
  const annee = Math.floor(index / 12);
  const mois = index - annee * 12 + 1;
  const jour = Math.min(date.getUTCDate(), joursDansMois(annee, mois));
  return dateCivile(annee, mois, jour);
}

export function moisLabel(date: Date): string {
  return `${MOIS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
