import { TypeMesure } from "@prisma/client";

export const TYPES_MESURE = [
  TypeMesure.POIDS,
  TypeMesure.TAILLE,
  TypeMesure.TOUR_TAILLE,
] as const;

export type TypeMesureConnu = (typeof TYPES_MESURE)[number];

export const LIBELLES_TYPE: Record<TypeMesure, string> = {
  POIDS: "Poids",
  TAILLE: "Taille",
  TOUR_TAILLE: "Tour de taille",
};

export const UNITES_TYPE: Record<TypeMesure, string> = {
  POIDS: "kg",
  TAILLE: "cm",
  TOUR_TAILLE: "cm",
};

const ESPACE_INSECABLE = "\u00A0";

/** Bornes stockées : décigrammes pour le poids, cm sinon. */
export const BORNES: Record<TypeMesure, { min: number; max: number }> = {
  POIDS: { min: 200, max: 2500 },
  TAILLE: { min: 100, max: 250 },
  TOUR_TAILLE: { min: 40, max: 200 },
};

export function estTypeMesure(valeur: string): valeur is TypeMesure {
  return (TYPES_MESURE as readonly string[]).includes(valeur);
}

/** Affiche la valeur stockée dans l’unité utilisateur. */
export function formaterValeur(type: TypeMesure, valeurStockee: number): string {
  if (type === TypeMesure.POIDS) {
    const kg = valeurStockee / 10;
    const texte =
      Number.isInteger(kg) ? kg.toFixed(0) : kg.toFixed(1).replace(".", ",");
    return `${texte}${ESPACE_INSECABLE}kg`;
  }
  return `${valeurStockee}${ESPACE_INSECABLE}cm`;
}

/** Valeur numérique pour le graphique (kg ou cm). */
export function valeurAffichee(type: TypeMesure, valeurStockee: number): number {
  return type === TypeMesure.POIDS ? valeurStockee / 10 : valeurStockee;
}

/**
 * Parse la saisie utilisateur vers l’entier stocké.
 * Accepte virgule ou point pour le poids (1 décimale max).
 */
export function parserSaisie(type: TypeMesure, texte: string): number | null {
  const compact = texte.trim().replace(/[\s\u00A0\u202F]/g, "");
  if (!compact) return null;

  if (type === TypeMesure.POIDS) {
    const match = /^(\d+)(?:[.,](\d))?$/.exec(compact);
    if (!match?.[1]) return null;
    const entiers = Number(match[1]);
    const dixieme = match[2] ? Number(match[2]) : 0;
    if (!Number.isInteger(entiers) || !Number.isInteger(dixieme)) return null;
    return entiers * 10 + dixieme;
  }

  if (!/^\d+$/.test(compact)) return null;
  const valeur = Number(compact);
  if (!Number.isSafeInteger(valeur)) return null;
  return valeur;
}

export function libelleVariation(
  type: TypeMesure,
  actuelle: number,
  precedente: number,
): string {
  const delta = actuelle - precedente;
  if (delta === 0) return "Stable";
  const signe = delta > 0 ? "+" : "−";
  return `${signe}${formaterValeur(type, Math.abs(delta))}`;
}
