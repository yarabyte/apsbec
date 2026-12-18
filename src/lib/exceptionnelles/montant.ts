/** `null` si vide, `NaN` si le texte n'est pas un entier. */
export function lireMontantSaisi(texte: string): number | null {
  const propre = texte.trim();
  if (propre.length === 0) return null;
  if (/[^\d\s\u00A0\u202F]/.test(propre)) return Number.NaN;

  const compact = propre.replace(/[\s\u00A0\u202F]/g, "");
  if (!/^\d+$/.test(compact)) return Number.NaN;

  const valeur = Number(compact);
  if (!Number.isSafeInteger(valeur)) return Number.NaN;
  return valeur;
}
