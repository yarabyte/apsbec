import sharp from "sharp";

import { TAILLE_MAX_STOCKEE } from "@/lib/depenses/image";

const COTE_INITIAL = 1_600;
const QUALITE_INITIALE = 70;
const PIXELS_MAX = 80_000_000;

export class JustificatifInvalide extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JustificatifInvalide";
  }
}

export type TypeImage = "jpeg" | "png" | "webp" | "gif" | "heic";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function typeImageReel(buffer: Buffer): TypeImage | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpeg";
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG)) return "png";
  if (buffer.length >= 6) {
    const entete = buffer.subarray(0, 6).toString("ascii");
    if (entete === "GIF87a" || entete === "GIF89a") return "gif";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  if (estHeic(buffer)) return "heic";
  return null;
}

function estHeic(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  if (buffer.subarray(4, 8).toString("ascii") !== "ftyp") return false;
  const marque = buffer.subarray(8, 12).toString("ascii");
  return (
    marque === "heic" ||
    marque === "heix" ||
    marque === "hevc" ||
    marque === "mif1" ||
    marque === "msf1"
  );
}

const PALIERS: { cote: number; qualite: number }[] = [
  { cote: COTE_INITIAL, qualite: QUALITE_INITIALE },
  { cote: COTE_INITIAL, qualite: 55 },
  { cote: COTE_INITIAL, qualite: 40 },
  { cote: 1280, qualite: 50 },
  { cote: 1024, qualite: 45 },
  { cote: 800, qualite: 40 },
  { cote: 640, qualite: 35 },
];

async function encoder(
  source: Buffer,
  cote: number,
  qualite: number,
): Promise<Buffer> {
  return sharp(source, {
    failOn: "error",
    limitInputPixels: PIXELS_MAX,
    animated: false,
  })
    .rotate()
    .flatten({ background: "#ffffff" })
    .resize({
      width: cote,
      height: cote,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: qualite })
    .toBuffer();
}

/**
 * Vérifie le type réel, réencode en JPEG et retire les métadonnées EXIF.
 * Le premier passage reprend 1 600 px et la qualité 70. Les suivants ne
 * servent que si le fichier dépasse encore 400 Ko.
 */
export async function preparerJustificatif(source: Buffer): Promise<Buffer> {
  const type = typeImageReel(source);
  if (type === "heic") {
    throw new JustificatifInvalide(
      "Cette photo est au format HEIC, qui n'est pas accepté. Reprenez-la en JPEG.",
    );
  }
  if (!type) {
    throw new JustificatifInvalide(
      "Le fichier n'est pas une image reconnue. Choisissez une photo JPEG ou PNG.",
    );
  }

  let sortie: Buffer | null = null;
  for (const palier of PALIERS) {
    try {
      sortie = await encoder(source, palier.cote, palier.qualite);
    } catch {
      throw new JustificatifInvalide(
        "Cette photo n'a pas pu être lue. Reprenez-la.",
      );
    }
    if (sortie.length < TAILLE_MAX_STOCKEE) return sortie;
  }

  throw new JustificatifInvalide("La photo est trop lourde. Reprenez-la.");
}
