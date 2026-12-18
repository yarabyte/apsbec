import { describe, expect, it } from "vitest";

import { parseIsoDate } from "@/lib/dates";
import { apercuTarif, dateEffetAutorisee, statutTarif } from "@/lib/reglages/tarifs";

const aujourdhui = parseIsoDate("2026-12-17")!;

describe("date d'effet d'un tarif", () => {
  it("accepte le 1er du mois suivant et refuse le mois en cours", () => {
    expect(dateEffetAutorisee(parseIsoDate("2027-01-01")!, aujourdhui)).toBe(true);
    expect(dateEffetAutorisee(parseIsoDate("2027-02-01")!, aujourdhui)).toBe(true);
    expect(dateEffetAutorisee(parseIsoDate("2026-12-01")!, aujourdhui)).toBe(false);
    expect(dateEffetAutorisee(parseIsoDate("2027-01-15")!, aujourdhui)).toBe(false);
    expect(dateEffetAutorisee(parseIsoDate("2026-11-01")!, aujourdhui)).toBe(false);
  });

  it("refuse le 1er du mois en cours, même ce jour-là", () => {
    const premier = parseIsoDate("2027-04-01")!;
    expect(dateEffetAutorisee(premier, premier)).toBe(false);
    expect(dateEffetAutorisee(parseIsoDate("2027-05-01")!, premier)).toBe(true);
  });

  it("annonce les mensualités à partir du mois choisi", () => {
    expect(apercuTarif("MENSUALITE", parseIsoDate("2027-02-01")!)).toBe(
      "Ce changement s'appliquera aux mensualités à partir de Février 2027.",
    );
    expect(apercuTarif("INSCRIPTION", parseIsoDate("2027-01-01")!)).toBe(
      "Ce changement s'appliquera aux inscriptions à partir de Janvier 2027.",
    );
  });

  it("distingue le tarif en vigueur, à venir et passé", () => {
    const tous = [
      { type: "MENSUALITE", dateEffet: parseIsoDate("2027-01-01")! },
      { type: "MENSUALITE", dateEffet: parseIsoDate("2027-07-01")! },
    ];
    const enJuillet = parseIsoDate("2027-08-01")!;
    expect(statutTarif(tous[0]!, tous, enJuillet)).toBe("Passé");
    expect(statutTarif(tous[1]!, tous, enJuillet)).toBe("En vigueur");
    expect(statutTarif(tous[1]!, tous, parseIsoDate("2027-03-01")!)).toBe("À venir");
  });
});
