import { describe, expect, it } from "vitest";

import { construirePointsGraphique } from "@/lib/mesures/graphique";

describe("graphique d’évolution", () => {
  it("renvoie null sans points", () => {
    expect(construirePointsGraphique([])).toBeNull();
  });

  it("place un seul point au centre", () => {
    const echelle = construirePointsGraphique([
      { date: new Date("2027-01-01T00:00:00.000Z"), valeur: 72 },
    ]);
    expect(echelle).not.toBeNull();
    expect(echelle!.points).toHaveLength(1);
    expect(echelle!.points[0]!.x).toBeCloseTo(
      echelle!.margeGauche +
        (echelle!.largeur - echelle!.margeGauche - echelle!.margeDroite) / 2,
    );
    expect(echelle!.ligne.startsWith("M")).toBe(true);
  });

  it("ordonne plusieurs points de gauche à droite", () => {
    const echelle = construirePointsGraphique([
      { date: new Date("2027-01-01T00:00:00.000Z"), valeur: 73 },
      { date: new Date("2027-02-01T00:00:00.000Z"), valeur: 72 },
      { date: new Date("2027-03-01T00:00:00.000Z"), valeur: 71 },
    ]);
    expect(echelle!.points.map((point) => point.x)).toEqual(
      [...echelle!.points.map((point) => point.x)].sort((a, b) => a - b),
    );
    expect(echelle!.points[0]!.y).toBeLessThan(echelle!.points[2]!.y);
  });
});
