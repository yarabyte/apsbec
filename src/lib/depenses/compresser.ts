import {
  QUALITE_JPEG_JUSTIFICATIF,
  TAILLE_MAX_ENVOI,
  TAILLE_MAX_STOCKEE,
  dimensionsJustificatif,
} from "@/lib/depenses/image";

const MESSAGE_ILLISIBLE = "Cette photo n'a pas pu être lue. Reprenez-la.";
const MESSAGE_LOURDE = "La photo est trop lourde. Reprenez-la.";

async function rendre(source: ImageBitmap, qualite: number): Promise<Blob> {
  const { largeur, hauteur } = dimensionsJustificatif(
    source.width,
    source.height,
  );
  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const contexte = canvas.getContext("2d");
  if (!contexte) throw new Error(MESSAGE_ILLISIBLE);

  contexte.fillStyle = "#ffffff";
  contexte.fillRect(0, 0, largeur, hauteur);
  contexte.drawImage(source, 0, 0, largeur, hauteur);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((resultat) => resolve(resultat), "image/jpeg", qualite);
  });
  if (!blob) throw new Error(MESSAGE_ILLISIBLE);
  return blob;
}

/** Compresse dans le navigateur : 1 600 px, JPEG 0,7, puis baisse la qualité si besoin. */
export async function compresserJustificatif(fichier: File): Promise<Blob> {
  if (fichier.size === 0) throw new Error(MESSAGE_ILLISIBLE);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(fichier, { imageOrientation: "from-image" });
  } catch {
    throw new Error(MESSAGE_ILLISIBLE);
  }

  try {
    const qualites = [QUALITE_JPEG_JUSTIFICATIF, 0.55, 0.4];
    let meilleur: Blob | null = null;
    for (const qualite of qualites) {
      meilleur = await rendre(bitmap, qualite);
      if (meilleur.size < TAILLE_MAX_STOCKEE) break;
    }
    if (!meilleur || meilleur.size > TAILLE_MAX_ENVOI) {
      throw new Error(MESSAGE_LOURDE);
    }
    return meilleur;
  } finally {
    bitmap.close();
  }
}
