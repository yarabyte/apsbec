export const ANNEES_NAISSANCE_MIN = 1920;

export const MOIS_NAISSANCE = [
  { valeur: "1", libelle: "Janvier" },
  { valeur: "2", libelle: "Février" },
  { valeur: "3", libelle: "Mars" },
  { valeur: "4", libelle: "Avril" },
  { valeur: "5", libelle: "Mai" },
  { valeur: "6", libelle: "Juin" },
  { valeur: "7", libelle: "Juillet" },
  { valeur: "8", libelle: "Août" },
  { valeur: "9", libelle: "Septembre" },
  { valeur: "10", libelle: "Octobre" },
  { valeur: "11", libelle: "Novembre" },
  { valeur: "12", libelle: "Décembre" },
] as const;

export function dateNaissance(
  annee: number,
  mois: number,
  jour: number,
): Date | null {
  if (
    !Number.isInteger(annee) ||
    !Number.isInteger(mois) ||
    !Number.isInteger(jour)
  ) {
    return null;
  }

  if (annee < ANNEES_NAISSANCE_MIN || mois < 1 || mois > 12 || jour < 1) {
    return null;
  }

  const date = new Date(Date.UTC(annee, mois - 1, jour));
  if (
    date.getUTCFullYear() !== annee ||
    date.getUTCMonth() !== mois - 1 ||
    date.getUTCDate() !== jour
  ) {
    return null;
  }

  return date;
}
