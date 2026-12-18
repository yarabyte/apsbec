export type SegmentWhatsApp =
  | { type: "texte"; contenu: string }
  | { type: "gras"; contenu: string }
  | { type: "italique"; contenu: string };

/**
 * Découpe une ligne au format WhatsApp (`*gras*`, `_italique_`).
 * Les marqueurs vides ou multi-lignes sont laissés tels quels.
 */
export function segmentsLigneWhatsApp(ligne: string): SegmentWhatsApp[] {
  if (!ligne) return [{ type: "texte", contenu: "" }];

  const segments: SegmentWhatsApp[] = [];
  const motif = /\*([^*\n]+)\*|_([^_\n]+)_/g;
  let curseur = 0;
  let match = motif.exec(ligne);

  while (match) {
    if (match.index > curseur) {
      segments.push({
        type: "texte",
        contenu: ligne.slice(curseur, match.index),
      });
    }
    if (match[1] !== undefined) {
      segments.push({ type: "gras", contenu: match[1] });
    } else if (match[2] !== undefined) {
      segments.push({ type: "italique", contenu: match[2] });
    }
    curseur = match.index + match[0].length;
    match = motif.exec(ligne);
  }

  if (curseur < ligne.length) {
    segments.push({ type: "texte", contenu: ligne.slice(curseur) });
  }

  return segments.length > 0 ? segments : [{ type: "texte", contenu: ligne }];
}

export function lignesWhatsApp(texte: string): SegmentWhatsApp[][] {
  return texte.split("\n").map(segmentsLigneWhatsApp);
}
