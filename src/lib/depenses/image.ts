/** Côté le plus long, en pixels, avant envoi. */
export const COTE_MAX_JUSTIFICATIF = 1_600;

/** Qualité JPEG demandée dans le navigateur (0 à 1). */
export const QUALITE_JPEG_JUSTIFICATIF = 0.7;

/** Taille maximale du fichier stocké sur le serveur. */
export const TAILLE_MAX_STOCKEE = 400 * 1024;

/** Taille maximale acceptée par l'action, avant le second passage sharp. */
export const TAILLE_MAX_ENVOI = 2 * 1024 * 1024;

export function dimensionsJustificatif(
  largeur: number,
  hauteur: number,
): { largeur: number; hauteur: number } {
  if (
    !Number.isFinite(largeur) ||
    !Number.isFinite(hauteur) ||
    largeur <= 0 ||
    hauteur <= 0
  ) {
    throw new Error("Dimensions invalides.");
  }

  const plusGrand = Math.max(largeur, hauteur);
  if (plusGrand <= COTE_MAX_JUSTIFICATIF) {
    return { largeur: Math.round(largeur), hauteur: Math.round(hauteur) };
  }

  const echelle = COTE_MAX_JUSTIFICATIF / plusGrand;
  return {
    largeur: Math.max(1, Math.round(largeur * echelle)),
    hauteur: Math.max(1, Math.round(hauteur * echelle)),
  };
}
