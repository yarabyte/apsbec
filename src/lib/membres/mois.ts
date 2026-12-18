export const MOIS = [
  { valeur: "1", libelle: "Janvier", court: "Janv" },
  { valeur: "2", libelle: "Février", court: "Févr" },
  { valeur: "3", libelle: "Mars", court: "Mars" },
  { valeur: "4", libelle: "Avril", court: "Avr" },
  { valeur: "5", libelle: "Mai", court: "Mai" },
  { valeur: "6", libelle: "Juin", court: "Juin" },
  { valeur: "7", libelle: "Juillet", court: "Juil" },
  { valeur: "8", libelle: "Août", court: "Août" },
  { valeur: "9", libelle: "Septembre", court: "Sept" },
  { valeur: "10", libelle: "Octobre", court: "Oct" },
  { valeur: "11", libelle: "Novembre", court: "Nov" },
  { valeur: "12", libelle: "Décembre", court: "Déc" },
] as const;

export function moisCourt(mois: number): string {
  return MOIS[mois - 1]?.court ?? String(mois);
}

export function moisLibelle(mois: number): string {
  return MOIS[mois - 1]?.libelle ?? String(mois);
}
