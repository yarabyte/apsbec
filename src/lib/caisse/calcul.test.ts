import { describe, expect, it } from "vitest";

import {
  moisDemande,
  optionsMois,
  repartitionParCategorie,
  soldeCaisse,
  totalDepensesComptabilisees,
  totalDuMois,
  totalEnAttente,
  totalVersementsComptabilises,
  type LigneDepense,
  type LigneVersement,
} from "@/lib/caisse/calcul";

const MARS = new Date("2027-03-15T00:00:00.000Z");
const FEVRIER = new Date("2027-02-02T00:00:00.000Z");

const VERSEMENTS: LigneVersement[] = [
  { montant: 10_000, annule: false, date: MARS },
  { montant: 3_000, annule: true, date: MARS },
  { montant: 2_000, annule: false, date: FEVRIER },
];

const DEPENSES: LigneDepense[] = [
  {
    montant: 4_000,
    statut: "VALIDEE",
    date: MARS,
    categorieId: "transport",
    categorieNom: "Transport",
  },
  {
    montant: 50_000,
    statut: "REJETEE",
    date: MARS,
    categorieId: "transport",
    categorieNom: "Transport",
  },
  {
    montant: 7_000,
    statut: "A_VALIDER",
    date: MARS,
    categorieId: "divers",
    categorieNom: "Divers",
  },
  {
    montant: 1_000,
    statut: "VALIDEE",
    date: FEVRIER,
    categorieId: "divers",
    categorieNom: "Divers",
  },
];

describe("solde de caisse", () => {
  it("ajoute les versements non annulés et retire seulement les dépenses validées", () => {
    const solde = soldeCaisse({
      soldeInitial: 100_000,
      totalVersements: totalVersementsComptabilises(VERSEMENTS),
      totalDepensesValidees: totalDepensesComptabilisees(DEPENSES),
    });

    expect(totalVersementsComptabilises(VERSEMENTS)).toBe(12_000);
    expect(totalDepensesComptabilisees(DEPENSES)).toBe(5_000);
    expect(solde).toBe(107_000);
  });

  it("une dépense rejetée ne change pas le solde", () => {
    const avant = soldeCaisse({
      soldeInitial: 20_000,
      totalVersements: 5_000,
      totalDepensesValidees: totalDepensesComptabilisees([
        {
          montant: 4_000,
          statut: "VALIDEE",
          date: MARS,
          categorieId: "a",
          categorieNom: "Transport",
        },
      ]),
    });
    const apresRejet = soldeCaisse({
      soldeInitial: 20_000,
      totalVersements: 5_000,
      totalDepensesValidees: totalDepensesComptabilisees([
        {
          montant: 4_000,
          statut: "VALIDEE",
          date: MARS,
          categorieId: "a",
          categorieNom: "Transport",
        },
        {
          montant: 50_000,
          statut: "REJETEE",
          date: MARS,
          categorieId: "a",
          categorieNom: "Transport",
        },
      ]),
    });
    const apresValidation = soldeCaisse({
      soldeInitial: 20_000,
      totalVersements: 5_000,
      totalDepensesValidees: totalDepensesComptabilisees([
        {
          montant: 4_000,
          statut: "VALIDEE",
          date: MARS,
          categorieId: "a",
          categorieNom: "Transport",
        },
        {
          montant: 50_000,
          statut: "VALIDEE",
          date: MARS,
          categorieId: "a",
          categorieNom: "Transport",
        },
      ]),
    });

    expect(apresRejet).toBe(avant);
    expect(apresValidation).toBe(avant - 50_000);
  });

  it("signale à part le montant en attente", () => {
    expect(totalEnAttente(DEPENSES)).toBe(7_000);
    expect(totalDepensesComptabilisees(DEPENSES)).toBe(5_000);
  });
});

describe("mouvements du mois", () => {
  it("limite les entrées et les sorties au mois choisi", () => {
    const entrees = totalDuMois(
      VERSEMENTS.filter((ligne) => !ligne.annule),
      new Date("2027-03-01T00:00:00.000Z"),
    );
    const sorties = totalDuMois(
      DEPENSES.filter((ligne) => ligne.statut === "VALIDEE"),
      new Date("2027-03-01T00:00:00.000Z"),
    );

    expect(entrees).toBe(10_000);
    expect(sorties).toBe(4_000);
  });

  it("répartit les sorties validées par catégorie", () => {
    expect(
      repartitionParCategorie(
        DEPENSES.filter((ligne) => estMars(ligne.date)),
      ),
    ).toEqual([{ categorieId: "transport", nom: "Transport", montant: 4_000 }]);
  });
});

describe("sélecteur de mois", () => {
  const aujourdhui = new Date("2027-03-17T00:00:00.000Z");

  it("revient au mois en cours si la demande est invalide ou future", () => {
    expect(moisDemande(undefined, aujourdhui).toISOString()).toBe(
      "2027-03-01T00:00:00.000Z",
    );
    expect(moisDemande("2027-13", aujourdhui).toISOString()).toBe(
      "2027-03-01T00:00:00.000Z",
    );
    expect(moisDemande("2027-04", aujourdhui).toISOString()).toBe(
      "2027-03-01T00:00:00.000Z",
    );
    expect(moisDemande("2027-01", aujourdhui).toISOString()).toBe(
      "2027-01-01T00:00:00.000Z",
    );
  });

  it("propose les mois du plus récent au plus ancien", () => {
    const options = optionsMois(aujourdhui, null);
    expect(options[0]).toEqual({ valeur: "2027-03", libelle: "Mars 2027" });
    expect(options).toHaveLength(24);
    expect(options.at(-1)?.valeur).toBe("2025-04");

    const ancien = optionsMois(
      aujourdhui,
      new Date("2020-06-15T00:00:00.000Z"),
    );
    expect(ancien.at(-1)?.valeur).toBe("2020-06");
  });
});

function estMars(date: Date): boolean {
  return date.getUTCMonth() === 2;
}
