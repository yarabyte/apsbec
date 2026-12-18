const ESPACE_INSECABLE = "\u00A0";
const MONTANT_INVALIDE = "Montant invalide.";

export function formatFCFA(montant: number): string {
  if (!Number.isInteger(montant)) {
    throw new Error("Le montant doit être un entier de FCFA.");
  }

  const signe = montant < 0 ? "-" : "";
  const groupes = Math.abs(montant)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ESPACE_INSECABLE);

  return `${signe}${groupes}${ESPACE_INSECABLE}FCFA`;
}

/** Montant groupé, sans le suffixe « FCFA ». */
export function formatMontant(montant: number): string {
  return formatFCFA(montant).replace(/\u00A0FCFA$/, "");
}

export function parseMontant(texte: string): number {
  if (/[.,-]/.test(texte)) {
    throw new Error(MONTANT_INVALIDE);
  }

  const compact = texte.trim().replace(/[\s\u00A0\u202F]/g, "");
  const correspondance = /^(\d+)(?:FCFA)?$/i.exec(compact);
  if (!correspondance) {
    throw new Error(MONTANT_INVALIDE);
  }

  const valeur = Number(correspondance[1]);
  if (!Number.isSafeInteger(valeur)) {
    throw new Error(MONTANT_INVALIDE);
  }

  return valeur;
}
