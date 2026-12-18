/** Mois d'adhésion imposé pour un ancien membre repris dans l'outil. */
export const ANNEE_REPRISE = 2027;
export const MOIS_REPRISE = 1;
export const CLE_MOIS_REPRISE = "2027-01";

export function dateReprise(): Date {
  return new Date(Date.UTC(ANNEE_REPRISE, MOIS_REPRISE - 1, 1));
}
