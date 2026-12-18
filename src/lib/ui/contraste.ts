export const COULEURS = {
  texte: "#231111",
  fond: "#F4F6F5",
  primaire: "#005523",
  primaireTexte: "#FFFFFF",
  jaune: "#F9D500",
  danger: "#B11212",
  dangerTexte: "#FFFFFF",
  secondaire: "#3D4A44",
  payeFond: "#E7F6E3",
} as const;

function ligne(composante: number): number {
  const c = composante / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const valeur = Number.parseInt(hex.slice(1), 16);
  const rouge = ligne((valeur >> 16) & 255);
  const vert = ligne((valeur >> 8) & 255);
  const bleu = ligne(valeur & 255);
  return 0.2126 * rouge + 0.7152 * vert + 0.0722 * bleu;
}

/** Rapport de contraste WCAG entre deux couleurs hex. */
export function contraste(premier: string, second: string): number {
  const a = luminance(premier);
  const b = luminance(second);
  const clair = Math.max(a, b);
  const fonce = Math.min(a, b);
  return (clair + 0.05) / (fonce + 0.05);
}
