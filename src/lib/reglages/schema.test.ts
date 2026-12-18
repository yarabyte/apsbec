import { describe, expect, it } from "vitest";

import { parseIsoDate } from "@/lib/dates";
import {
  creerSchemaTarif,
  schemaCaisse,
  schemaPaiement,
} from "@/lib/reglages/schema";

const aujourdhui = parseIsoDate("2026-12-17")!;

describe("schémas des réglages", () => {
  it("accepte une mensualité au 1er d'un mois à venir", () => {
    const schema = creerSchemaTarif(aujourdhui);
    expect(
      schema.safeParse({ type: "MENSUALITE", montant: "2 500", mois: "2027-02" })
        .success,
    ).toBe(true);
    expect(
      schema.safeParse({ type: "MENSUALITE", montant: "2500", mois: "2026-12" })
        .success,
    ).toBe(false);
    expect(
      schema.safeParse({ type: "MENSUALITE", montant: "2500.5", mois: "2027-02" })
        .success,
    ).toBe(false);
  });

  it("borne le jour limite et le seuil", () => {
    const valide = {
      jourLimite: 10,
      seuilRetardMois: 2,
      telephone: "6 77 00 11 22",
    };
    expect(schemaPaiement.safeParse(valide).success).toBe(true);
    expect(schemaPaiement.safeParse({ ...valide, jourLimite: 0 }).success).toBe(false);
    expect(schemaPaiement.safeParse({ ...valide, jourLimite: 29 }).success).toBe(false);
    expect(schemaPaiement.safeParse({ ...valide, seuilRetardMois: 13 }).success).toBe(
      false,
    );
    expect(schemaPaiement.safeParse({ ...valide, telephone: "123" }).success).toBe(
      false,
    );
  });

  it("exige un motif pour modifier le solde initial", () => {
    expect(schemaCaisse.safeParse({ soldeInitial: "0", motif: "Reprise 2026" }).success).toBe(
      true,
    );
    expect(schemaCaisse.safeParse({ soldeInitial: "-1", motif: "Reprise 2026" }).success).toBe(
      false,
    );
    expect(schemaCaisse.safeParse({ soldeInitial: "1000", motif: "court" }).success).toBe(
      false,
    );
  });
});
