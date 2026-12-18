import { describe, expect, it } from "vitest";

import { lireMontantSaisi, schemaCreation } from "./schema";

function donnees(
  partiel: Partial<{
    titre: string;
    type: "FIXE_TOUS" | "FIXE_CHOISIS" | "LIBRE";
    montant: number | null;
    objectif: number | null;
    dateLimite: string;
    membreIds: string[];
  }> = {},
) {
  return {
    titre: "Tenue officielle 2027",
    type: "FIXE_TOUS" as const,
    montant: 10_000,
    objectif: null,
    dateLimite: "",
    membreIds: [],
    ...partiel,
  };
}

describe("schema de création", () => {
  it("accepte un montant fixe et une date limite vide", () => {
    expect(schemaCreation.safeParse(donnees()).success).toBe(true);
    expect(
      schemaCreation.safeParse(donnees({ dateLimite: "2027-03-31" })).success,
    ).toBe(true);
  });

  it("exige un montant sauf pour une collecte libre", () => {
    expect(schemaCreation.safeParse(donnees({ montant: null })).success).toBe(
      false,
    );
    expect(
      schemaCreation.safeParse(
        donnees({ type: "LIBRE", montant: null, objectif: 80_000 }),
      ).success,
    ).toBe(true);
    expect(
      schemaCreation.safeParse(
        donnees({ type: "LIBRE", montant: null, objectif: null }),
      ).success,
    ).toBe(true);
    expect(
      schemaCreation.safeParse(donnees({ type: "LIBRE", montant: 1_000 })).success,
    ).toBe(false);
    expect(schemaCreation.safeParse(donnees({ objectif: 1_000 })).success).toBe(
      false,
    );
  });

  it("exige au moins un membre pour un montant fixe choisi", () => {
    expect(
      schemaCreation.safeParse(
        donnees({ type: "FIXE_CHOISIS", membreIds: [] }),
      ).success,
    ).toBe(false);
    expect(
      schemaCreation.safeParse(
        donnees({ type: "FIXE_CHOISIS", membreIds: ["a", "b"] }),
      ).success,
    ).toBe(true);
    expect(
      schemaCreation.safeParse(
        donnees({ type: "FIXE_CHOISIS", membreIds: ["a", "a"] }),
      ).success,
    ).toBe(false);
  });

  it("refuse une date impossible", () => {
    expect(
      schemaCreation.safeParse(donnees({ dateLimite: "2027-02-31" })).success,
    ).toBe(false);
  });
});

describe("lireMontantSaisi", () => {
  it("lit un entier et rejette les décimales", () => {
    expect(lireMontantSaisi("")).toBeNull();
    expect(lireMontantSaisi("10 000")).toBe(10_000);
    expect(lireMontantSaisi("10\u00A0000")).toBe(10_000);
    expect(Number.isNaN(lireMontantSaisi("10.5"))).toBe(true);
    expect(Number.isNaN(lireMontantSaisi("10,5"))).toBe(true);
    expect(Number.isNaN(lireMontantSaisi("abc"))).toBe(true);
  });
});
