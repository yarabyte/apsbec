export const TAILLE_LOT = 20;

export function decouperLots<T>(elements: readonly T[], taille: number): T[][] {
  if (!Number.isInteger(taille) || taille < 1) {
    throw new Error("La taille d'un lot doit être un entier positif.");
  }
  const lots: T[][] = [];
  for (let index = 0; index < elements.length; index += taille) {
    lots.push(elements.slice(index, index + taille));
  }
  return lots;
}

function nombreFr(valeur: number): string {
  return Math.trunc(valeur)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
}

export function dureeLisible(dureeMs: number): string {
  const ms = Math.max(0, Math.round(dureeMs));
  if (ms < 1000) return `${nombreFr(ms)} ms`;

  const dixiemes = Math.round(ms / 100);
  const entier = Math.trunc(dixiemes / 10);
  const decimale = dixiemes - entier * 10;
  if (decimale === 0) return `${nombreFr(entier)} s`;
  return `${nombreFr(entier)},${decimale} s`;
}

export function texteDureeRecalcul(membres: number, dureeMs: number): string {
  const mot = membres === 1 ? "membre" : "membres";
  return `Recalcul terminé : ${nombreFr(membres)} ${mot} en ${dureeLisible(dureeMs)}.`;
}
