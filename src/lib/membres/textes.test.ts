import { describe, expect, it } from "vitest";

import { formatFCFA } from "@/lib/money";
import {
  inscriptionDue,
  libelleSituation,
  libelleVersement,
  valeurInscription,
} from "@/lib/membres/textes";

describe("libelleSituation", () => {
  it("décrit le retard, l'avance et l'inscription seule", () => {
    expect(
      libelleSituation({
        montantDu: 4000,
        retardMois: 2,
        avanceMois: 0,
        avancePartielle: 0,
      }),
    ).toBe("2 mois de retard");
    expect(
      libelleSituation({
        montantDu: 2000,
        retardMois: 1,
        avanceMois: 0,
        avancePartielle: 0,
      }),
    ).toBe("1 mois de retard");
    expect(
      libelleSituation({
        montantDu: 0,
        retardMois: 0,
        avanceMois: 1,
        avancePartielle: 0,
      }),
    ).toBe("1 mois d'avance");
    expect(
      libelleSituation({
        montantDu: 0,
        retardMois: 0,
        avanceMois: 2,
        avancePartielle: 1000,
      }),
    ).toBe(`2 mois d'avance et ${formatFCFA(1000)}`);
    expect(
      libelleSituation({
        montantDu: 0,
        retardMois: 0,
        avanceMois: 0,
        avancePartielle: 1000,
      }),
    ).toBe(`Avance de ${formatFCFA(1000)}`);
    expect(
      libelleSituation({
        montantDu: 5000,
        retardMois: 0,
        avanceMois: 0,
        avancePartielle: 0,
      }),
    ).toBe("À jour des mois");
    expect(
      libelleSituation({
        montantDu: 0,
        retardMois: 0,
        avanceMois: 0,
        avancePartielle: 0,
      }),
    ).toBe("À jour");
  });
});

describe("inscription", () => {
  it("distingue une inscription due, payée ou absente", () => {
    expect(valeurInscription(true, false)).toBe("Non payée");
    expect(valeurInscription(true, true)).toBe("Payée");
    expect(valeurInscription(false, false)).toBe("Non due");
    expect(
      inscriptionDue([{ statut: "HORS_ADHESION" }, { statut: "SUSPENDU" }]),
    ).toBe(false);
    expect(inscriptionDue([{ statut: "DU" }])).toBe(true);
  });
});

describe("libelleVersement", () => {
  it("assemble la date, le montant et le mode", () => {
    expect(
      libelleVersement({
        date: new Date("2027-03-05T00:00:00.000Z"),
        montant: 10000,
        mode: "ESPECES",
        reference: null,
      }),
    ).toBe(`05/03/2027 · ${formatFCFA(10000)} · Espèces`);
    expect(
      libelleVersement({
        date: new Date("2027-03-05T00:00:00.000Z"),
        montant: 2000,
        mode: "MOBILE_MONEY",
        reference: "MM-12",
      }),
    ).toContain("Mobile Money · MM-12");
  });
});
