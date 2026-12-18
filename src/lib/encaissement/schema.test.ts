import { describe, expect, it } from "vitest";

import { creerSchemaEncaissement } from "./schema";
import { formaterNumeroRecu } from "./numero";

const CINQ_MARS = new Date("2027-03-05T00:00:00.000Z");

function donnees(
  partiel: Partial<{
    membreId: string;
    montant: number;
    mode: "ESPECES" | "MOBILE_MONEY";
    reference: string;
    date: string;
    jeton: string;
  }> = {},
) {
  return {
    membreId: "membre",
    pour: "cotisation",
    montant: 10_000,
    mode: "ESPECES" as const,
    reference: "",
    date: "2027-03-05",
    jeton: "0123456789abcdef0123",
    ...partiel,
  };
}

describe("formaterNumeroRecu", () => {
  it("aligne la séquence sur 4 chiffres", () => {
    expect(formaterNumeroRecu(2027, 42)).toBe("2027-0042");
    expect(formaterNumeroRecu(2027, 1)).toBe("2027-0001");
  });
});

describe("schema d'encaissement", () => {
  const schema = creerSchemaEncaissement(CINQ_MARS);

  it("accepte le jour même et le 60e jour en arrière", () => {
    expect(schema.safeParse(donnees()).success).toBe(true);
    expect(schema.safeParse(donnees({ date: "2027-01-04" })).success).toBe(true);
  });

  it("refuse une date future ou trop ancienne", () => {
    const futur = schema.safeParse(donnees({ date: "2027-03-06" }));
    const ancien = schema.safeParse(donnees({ date: "2027-01-03" }));
    expect(futur.success).toBe(false);
    expect(ancien.success).toBe(false);
    if (!futur.success) {
      expect(futur.error.issues.some((issue) => /futur/i.test(issue.message))).toBe(
        true,
      );
    }
    if (!ancien.success) {
      expect(ancien.error.issues.some((issue) => /60 jours/i.test(issue.message))).toBe(
        true,
      );
    }
  });

  it("exige la référence seulement pour Mobile Money", () => {
    expect(
      schema.safeParse(donnees({ mode: "MOBILE_MONEY", reference: "" })).success,
    ).toBe(false);
    expect(
      schema.safeParse(donnees({ mode: "MOBILE_MONEY", reference: "OM1" })).success,
    ).toBe(true);
    expect(schema.safeParse(donnees({ reference: "" })).success).toBe(true);
  });

  it("refuse un montant nul", () => {
    expect(schema.safeParse(donnees({ montant: 0 })).success).toBe(false);
  });
});
