import { describe, expect, it } from "vitest";

import type { ImputationLedger } from "@/lib/ledger/types";
import {
  calculerEtats,
  dateIsoCivile,
  estNouveauMembre,
  imputationsPersistantes,
  lireContexte,
  type MembreLigne,
} from "@/server/vers-ledger";

const TARIFS = [
  {
    type: "INSCRIPTION" as const,
    montant: 5000,
    dateEffet: new Date("2027-01-01T00:00:00.000Z"),
  },
  {
    type: "MENSUALITE" as const,
    montant: 2000,
    dateEffet: new Date("2027-01-01T00:00:00.000Z"),
  },
];

const REGLAGES = { jourLimite: 10, seuilRetardMois: 2 };

function membre(partiel: Partial<MembreLigne> & Pick<MembreLigne, "id">): MembreLigne {
  return {
    nom: "Abena",
    prenom: "Paul",
    telephone: "+237677000000",
    statut: "ACTIF",
    dateDemande: new Date("2027-01-05T00:00:00.000Z"),
    moisAdhesion: new Date("2027-01-01T00:00:00.000Z"),
    moisDemission: null,
    soldeOuverture: 0,
    ...partiel,
  };
}

describe("estNouveauMembre", () => {
  it("traite un adhérent du mois de sa demande comme nouveau", () => {
    expect(
      estNouveauMembre(
        new Date("2026-12-17T00:00:00.000Z"),
        new Date("2026-12-01T00:00:00.000Z"),
      ),
    ).toBe(true);
  });

  it("traite la reprise de janvier 2027 comme un ancien", () => {
    expect(
      estNouveauMembre(
        new Date("2026-12-17T00:00:00.000Z"),
        new Date("2027-01-01T00:00:00.000Z"),
      ),
    ).toBe(false);
  });

  it("laisse nouveau un adhérent arrivé en janvier 2027", () => {
    expect(
      estNouveauMembre(
        new Date("2027-01-15T00:00:00.000Z"),
        new Date("2027-01-01T00:00:00.000Z"),
      ),
    ).toBe(true);
  });

  it("garde le délai d'un nouveau membre dont le mois a été corrigé", () => {
    expect(
      estNouveauMembre(
        new Date("2027-03-02T00:00:00.000Z"),
        new Date("2027-02-01T00:00:00.000Z"),
      ),
    ).toBe(true);
  });
});

describe("lireContexte", () => {
  it("sépare les tarifs et les réglages", () => {
    const contexte = lireContexte([
      {
        origine: "tarif",
        type: "MENSUALITE",
        montant: 2000,
        dateEffet: "2027-01-01",
        jourLimite: null,
        seuilRetardMois: null,
      },
      {
        origine: "reglages",
        type: null,
        montant: null,
        dateEffet: null,
        jourLimite: 10,
        seuilRetardMois: 2,
      },
    ]);

    expect(contexte.reglages).toEqual({ jourLimite: 10, seuilRetardMois: 2 });
    expect(contexte.tarifs).toEqual([
      {
        type: "MENSUALITE",
        montant: 2000,
        dateEffet: new Date("2027-01-01T00:00:00.000Z"),
      },
    ]);
  });

  it("refuse un contexte sans réglages", () => {
    expect(() => lireContexte([])).toThrow(/réglages/i);
  });
});

describe("dateIsoCivile", () => {
  it("lit une date au format ISO", () => {
    expect(dateIsoCivile("2027-03-15T00:00:00.000Z").toISOString()).toBe(
      "2027-03-15T00:00:00.000Z",
    );
  });
});

describe("imputationsPersistantes", () => {
  it("écarte le versement virtuel d'ouverture", () => {
    const imputations: ImputationLedger[] = [
      {
        versementId: "ouverture",
        cleEcheance: "inscription-2027",
        type: "INSCRIPTION",
        annee: 2027,
        mois: null,
        montant: 4000,
      },
      {
        versementId: "v1",
        cleEcheance: "mensualite-2027-3",
        type: "MENSUALITE",
        annee: 2027,
        mois: 3,
        montant: 2000,
      },
    ];

    expect(imputationsPersistantes("m1", imputations)).toEqual([
      {
        versementId: "v1",
        membreId: "m1",
        echeance: "MENSUALITE",
        annee: 2027,
        mois: 3,
        montant: 2000,
      },
    ]);
  });
});

describe("calculerEtats", () => {
  it("n'impute pas le versement d'un membre sur un autre", () => {
    const dateRef = new Date("2027-03-15T00:00:00.000Z");
    const etats = calculerEtats(
      [membre({ id: "a", nom: "Abena" }), membre({ id: "b", nom: "Bella" })],
      [],
      [
        {
          id: "v-a",
          membreId: "a",
          date: new Date("2027-01-20T00:00:00.000Z"),
          createdAt: new Date("2027-01-20T08:00:00.000Z"),
          montant: 2000,
        },
      ],
      TARIFS,
      REGLAGES,
      dateRef,
    );

    const a = etats.find((ligne) => ligne.id === "a");
    const b = etats.find((ligne) => ligne.id === "b");
    expect(a?.montantDu).toBeLessThan(b?.montantDu ?? 0);
    expect(a?.montantDu).toBe((b?.montantDu ?? 0) - 2000);
  });
});
