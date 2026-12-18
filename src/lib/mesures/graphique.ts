export type PointMesure = {
  date: Date;
  valeur: number;
};

export type PointGraphique = {
  x: number;
  y: number;
  valeur: number;
  date: Date;
};

export type EchelleGraphique = {
  largeur: number;
  hauteur: number;
  margeGauche: number;
  margeDroite: number;
  margeHaut: number;
  margeBas: number;
  minY: number;
  maxY: number;
  points: PointGraphique[];
  ligne: string;
};

const DEFAUT = {
  largeur: 320,
  hauteur: 180,
  margeGauche: 36,
  margeDroite: 12,
  margeHaut: 12,
  margeBas: 28,
} as const;

function arrondirEchelle(min: number, max: number): { minY: number; maxY: number } {
  if (min === max) {
    const pad = Math.max(Math.abs(min) * 0.05, 1);
    return { minY: min - pad, maxY: max + pad };
  }
  const amplitude = max - min;
  const pad = amplitude * 0.1;
  return { minY: min - pad, maxY: max + pad };
}

/** Construit les coordonnées SVG à partir de mesures chronologiques croissantes. */
export function construirePointsGraphique(
  mesures: readonly PointMesure[],
  options: Partial<typeof DEFAUT> = {},
): EchelleGraphique | null {
  if (mesures.length === 0) return null;

  const largeur = options.largeur ?? DEFAUT.largeur;
  const hauteur = options.hauteur ?? DEFAUT.hauteur;
  const margeGauche = options.margeGauche ?? DEFAUT.margeGauche;
  const margeDroite = options.margeDroite ?? DEFAUT.margeDroite;
  const margeHaut = options.margeHaut ?? DEFAUT.margeHaut;
  const margeBas = options.margeBas ?? DEFAUT.margeBas;

  const zoneX = largeur - margeGauche - margeDroite;
  const zoneY = hauteur - margeHaut - margeBas;

  const valeurs = mesures.map((mesure) => mesure.valeur);
  const { minY, maxY } = arrondirEchelle(
    Math.min(...valeurs),
    Math.max(...valeurs),
  );
  const amplitude = maxY - minY || 1;

  const points: PointGraphique[] = mesures.map((mesure, index) => {
    const ratioX =
      mesures.length === 1 ? 0.5 : index / (mesures.length - 1);
    const x = margeGauche + ratioX * zoneX;
    const y = margeHaut + ((maxY - mesure.valeur) / amplitude) * zoneY;
    return { x, y, valeur: mesure.valeur, date: mesure.date };
  });

  const ligne = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");

  return {
    largeur,
    hauteur,
    margeGauche,
    margeDroite,
    margeHaut,
    margeBas,
    minY,
    maxY,
    points,
    ligne,
  };
}
