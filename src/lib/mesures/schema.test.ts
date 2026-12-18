import { TypeMesure } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  creerSchemaAjoutMesure,
  parserAjoutMesure,
} from "@/lib/mesures/schema";

const AUJOURDHUI = new Date("2026-12-18T00:00:00.000Z");

describe("schema ajout mesure", () => {
  it("accepte un poids valide", () => {
    const resultat = creerSchemaAjoutMesure(AUJOURDHUI).safeParse({
      type: TypeMesure.POIDS,
      date: "2026-12-18",
      valeur: "72,5",
      note: "matin",
    });
    expect(resultat.success).toBe(true);
    if (resultat.success) {
      const parse = parserAjoutMesure(resultat.data);
      expect(parse.valeur).toBe(725);
      expect(parse.note).toBe("matin");
    }
  });

  it("refuse une date future", () => {
    const resultat = creerSchemaAjoutMesure(AUJOURDHUI).safeParse({
      type: TypeMesure.TAILLE,
      date: "2026-12-19",
      valeur: "175",
      note: "",
    });
    expect(resultat.success).toBe(false);
  });

  it("refuse une valeur hors bornes", () => {
    const resultat = creerSchemaAjoutMesure(AUJOURDHUI).safeParse({
      type: TypeMesure.POIDS,
      date: "2026-12-18",
      valeur: "10",
      note: "",
    });
    expect(resultat.success).toBe(false);
  });
});
