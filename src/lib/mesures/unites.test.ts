import { TypeMesure } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  formaterValeur,
  libelleVariation,
  parserSaisie,
  valeurAffichee,
} from "@/lib/mesures/unites";

describe("unités de mesures", () => {
  it("parse et formate le poids en décigrammes", () => {
    expect(parserSaisie(TypeMesure.POIDS, "72")).toBe(720);
    expect(parserSaisie(TypeMesure.POIDS, "72,5")).toBe(725);
    expect(parserSaisie(TypeMesure.POIDS, "72.5")).toBe(725);
    expect(parserSaisie(TypeMesure.POIDS, "72,55")).toBeNull();
    expect(formaterValeur(TypeMesure.POIDS, 720)).toBe("72\u00A0kg");
    expect(formaterValeur(TypeMesure.POIDS, 725)).toBe("72,5\u00A0kg");
    expect(valeurAffichee(TypeMesure.POIDS, 725)).toBe(72.5);
  });

  it("parse la taille en centimètres entiers", () => {
    expect(parserSaisie(TypeMesure.TAILLE, "175")).toBe(175);
    expect(parserSaisie(TypeMesure.TAILLE, "175,5")).toBeNull();
    expect(formaterValeur(TypeMesure.TAILLE, 175)).toBe("175\u00A0cm");
  });

  it("calcule la variation", () => {
    expect(libelleVariation(TypeMesure.POIDS, 720, 725)).toBe("−0,5\u00A0kg");
    expect(libelleVariation(TypeMesure.POIDS, 725, 720)).toBe("+0,5\u00A0kg");
    expect(libelleVariation(TypeMesure.POIDS, 720, 720)).toBe("Stable");
  });
});
