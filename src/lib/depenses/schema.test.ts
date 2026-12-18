import { describe, expect, it } from "vitest";

import { creerSchemaDepense } from "@/lib/depenses/schema";

const AUJOURDHUI = new Date("2027-03-17T00:00:00.000Z");

const VALIDE = {
  montant: 5_000,
  categorieId: "cat",
  motif: "Ballons",
  date: "2027-03-17",
};

describe("schéma d'une dépense", () => {
  it("accepte une dépense du jour", () => {
    expect(creerSchemaDepense(AUJOURDHUI).safeParse(VALIDE).success).toBe(true);
  });

  it("refuse une date future et un montant vide", () => {
    const schema = creerSchemaDepense(AUJOURDHUI);
    const future = schema.safeParse({ ...VALIDE, date: "2027-03-18" });
    const vide = schema.safeParse({ ...VALIDE, montant: 0, motif: "  " });

    expect(future.success).toBe(false);
    expect(vide.success).toBe(false);
  });
});
