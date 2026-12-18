import { describe, expect, it } from "vitest";

import {
  COTE_MAX_JUSTIFICATIF,
  QUALITE_JPEG_JUSTIFICATIF,
  TAILLE_MAX_STOCKEE,
  dimensionsJustificatif,
} from "@/lib/depenses/image";

describe("préparation d'un justificatif", () => {
  it("réduit le plus grand côté à 1 600 px", () => {
    expect(COTE_MAX_JUSTIFICATIF).toBe(1_600);
    expect(QUALITE_JPEG_JUSTIFICATIF).toBe(0.7);
    expect(TAILLE_MAX_STOCKEE).toBe(400 * 1024);
    expect(dimensionsJustificatif(4032, 3024)).toEqual({
      largeur: 1600,
      hauteur: 1200,
    });
    expect(dimensionsJustificatif(1000, 2000)).toEqual({
      largeur: 800,
      hauteur: 1600,
    });
  });

  it("laisse une photo déjà petite telle quelle", () => {
    expect(dimensionsJustificatif(800, 600)).toEqual({
      largeur: 800,
      hauteur: 600,
    });
  });
});
