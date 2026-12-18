import { parseMontant, formatFCFA } from "@/lib/money";

const MONTANT_MAX = 100_000_000;

export function soldeDepuisSaisie(
  solde: string,
  sens: "dette" | "avance",
): number {
  const propre = solde.trim();
  if (propre === "") return 0;
  const montant = parseMontant(propre);
  if (montant > MONTANT_MAX) {
    throw new Error("Le montant est trop élevé.");
  }
  return sens === "avance" ? -montant : montant;
}

export function libelleSaisieSolde(
  sens: "dette" | "avance",
  montant: string,
): string | null {
  if (!/^\d+$/.test(montant.trim())) return null;
  try {
    const valeur = soldeDepuisSaisie(montant, sens);
    if (valeur === 0) return "Sera enregistré : aucun solde.";
    if (valeur > 0) {
      return `Sera enregistré comme une dette de ${formatFCFA(valeur)}.`;
    }
    return `Sera enregistré comme une avance de ${formatFCFA(-valeur)}.`;
  } catch {
    return null;
  }
}
