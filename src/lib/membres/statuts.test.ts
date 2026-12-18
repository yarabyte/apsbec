import { describe, expect, it } from "vitest";

import { monthKey } from "@/lib/dates";
import { etat, type EntreeLedger, type MembreLedger } from "@/lib/ledger";
import {
  inscriptionDue,
  libelleSituation,
  valeurInscription,
} from "@/lib/membres/textes";
import { formatFCFA } from "@/lib/money";
import {
  chevaucheUneSuspension,
  clotureReactivation,
  construireContexteFiche,
  moisParDefaut,
  planReprise,
  texteDetteRestante,
} from "@/lib/membres/statuts";
import {
  creerSchemaSolde,
  dateMois,
  schemaSuspension,
} from "@/lib/membres/statuts-schema";

function d(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

const REGLAGES = { jourLimite: 10, seuilRetardMois: 2 };
const TARIFS = [
  { type: "INSCRIPTION" as const, montant: 5_000, dateEffet: d("2020-01-01") },
  { type: "MENSUALITE" as const, montant: 2_000, dateEffet: d("2020-01-01") },
];

function membre(overrides: Partial<MembreLedger> = {}): MembreLedger {
  return {
    dateDemande: d("2027-01-01"),
    moisAdhesion: d("2027-01-01"),
    moisDemission: null,
    soldeOuverture: 0,
    estNouveau: false,
    ...overrides,
  };
}

function entree(overrides: Partial<EntreeLedger> = {}): EntreeLedger {
  return {
    membre: membre(),
    suspensions: [],
    versements: [],
    tarifs: TARIFS,
    reglages: REGLAGES,
    ...overrides,
  };
}

describe("chevauchement des suspensions", () => {
  const janvierJuin = { moisDebut: d("2027-01-01"), moisFin: d("2027-06-01") };

  it("refuse un mois commun et accepte deux périodes qui se suivent", () => {
    expect(
      chevaucheUneSuspension(
        [janvierJuin],
        { moisDebut: d("2027-06-01"), moisFin: d("2027-08-01") },
      ),
    ).toBe(true);
    expect(
      chevaucheUneSuspension(
        [janvierJuin],
        { moisDebut: d("2027-07-01"), moisFin: d("2027-08-01") },
      ),
    ).toBe(false);
    expect(
      chevaucheUneSuspension(
        [{ moisDebut: d("2027-01-01"), moisFin: null }],
        { moisDebut: d("2027-04-01"), moisFin: null },
      ),
    ).toBe(true);
    expect(
      chevaucheUneSuspension(
        [{ moisDebut: d("2027-01-01"), moisFin: d("2027-03-01") }],
        { moisDebut: d("2027-04-01"), moisFin: null },
      ),
    ).toBe(false);
  });
});

describe("réactivation", () => {
  it("ferme la suspension ouverte au mois précédent", () => {
    const fin = clotureReactivation(d("2027-01-01"), d("2027-07-15"));
    expect(fin && monthKey(fin)).toBe("2027-06");

    const plan = planReprise(
      "SUSPENDU",
      [{ id: "s", moisDebut: d("2027-01-01"), moisFin: null }],
      d("2027-07-15"),
    );
    expect(plan.possible).toBe(true);
    if (!plan.possible) return;
    expect(plan.retraits).toEqual([]);
    expect(plan.fermetures.map((item) => monthKey(item.moisFin))).toEqual([
      "2027-06",
    ]);
    expect(plan.texte).toContain("juin 2027");
  });

  it("retire une suspension qui n'a pas commencé avant le mois courant", () => {
    const plan = planReprise(
      "SUSPENDU",
      [{ id: "s", moisDebut: d("2027-07-01"), moisFin: null }],
      d("2027-07-15"),
    );
    expect(plan.possible).toBe(true);
    if (!plan.possible) return;
    expect(plan.retraits).toEqual(["s"]);
    expect(plan.fermetures).toEqual([]);
  });

  it("réactive sans déplacer une suspension déjà datée", () => {
    const plan = planReprise(
      "SUSPENDU",
      [{ id: "s", moisDebut: d("2027-01-01"), moisFin: d("2027-06-01") }],
      d("2027-07-15"),
    );
    expect(plan).toMatchObject({
      possible: true,
      fermetures: [],
      retraits: [],
    });
  });
});

describe("cas D — suspension janvier–juin, reprise juillet", () => {
  it("donne l'état du cahier des charges au 15 juillet", () => {
    const plan = planReprise(
      "SUSPENDU",
      [{ id: "s", moisDebut: d("2027-01-01"), moisFin: null }],
      d("2027-07-15"),
    );
    expect(plan.possible).toBe(true);
    if (!plan.possible || !plan.fermetures[0]) return;

    const situation = etat({
      ...entree({
        suspensions: [
          { moisDebut: d("2027-01-01"), moisFin: plan.fermetures[0].moisFin },
        ],
      }),
      dateRef: d("2027-07-15"),
    });

    expect(situation.montantDu).toBe(7_000);
    expect(situation.retardMois).toBe(1);
    expect(situation.pastille).toBe("ALERTE");
    expect(situation.inscriptionAnneePayee).toBe(false);
    expect(formatFCFA(situation.montantDu)).toBe("7\u00A0000\u00A0FCFA");
    expect(libelleSituation(situation)).toBe("1 mois de retard");
    expect(
      valeurInscription(
        inscriptionDue(situation.grille),
        situation.inscriptionAnneePayee,
      ),
    ).toBe("Non payée");
    for (let mois = 1; mois <= 6; mois += 1) {
      expect(situation.grille[mois - 1]?.statut).toBe("SUSPENDU");
    }
    expect(situation.grille[6]?.statut).toBe("EN_RETARD");
    expect(situation.grille[7]?.statut).toBe("FUTUR");
    expect(texteDetteRestante(situation.montantDu, libelleSituation(situation))).toBe(
      "Dette qui restera due : 7\u00A0000\u00A0FCFA · 1 mois de retard.",
    );
  });
});

describe("mois proposé", () => {
  it("reste sur le mois courant, ou sur l'adhésion si elle est plus tard", () => {
    expect(moisParDefaut(d("2027-01-01"), d("2027-07-15"))).toEqual({
      annee: "2027",
      mois: "7",
    });
    expect(moisParDefaut(d("2027-01-01"), d("2026-12-17"))).toEqual({
      annee: "2027",
      mois: "1",
    });
  });
});

describe("schémas", () => {
  const base = {
    membreId: "m",
    moisDebut: "1",
    anneeDebut: "2027",
    sansFin: false,
    moisFin: "6",
    anneeFin: "2027",
    motif: "Absence",
  };

  it("refuse une fin antérieure au début", () => {
    expect(schemaSuspension.safeParse({ ...base, moisFin: "1", moisDebut: "6" }).success).toBe(
      false,
    );
    expect(schemaSuspension.safeParse({ ...base, sansFin: true, moisFin: "" }).success).toBe(
      true,
    );
    expect(dateMois("2027", "6")?.toISOString()).toBe("2027-06-01T00:00:00.000Z");
  });

  it("n'exige le motif de déverrouillage que lorsque le solde est verrouillé", () => {
    const ouvert = creerSchemaSolde(false);
    const verrouille = creerSchemaSolde(true);
    expect(
      ouvert.safeParse({
        membreId: "m",
        sens: "dette",
        montant: "6000",
        motif: "",
      }).success,
    ).toBe(true);
    expect(
      verrouille.safeParse({
        membreId: "m",
        sens: "avance",
        montant: "4000",
        motif: "court",
      }).success,
    ).toBe(false);
    expect(
      verrouille.safeParse({
        membreId: "m",
        sens: "avance",
        montant: "4000",
        motif: "Correction après versement",
      }).success,
    ).toBe(true);
    expect(
      verrouille.safeParse({
        membreId: "m",
        sens: "dette",
        montant: "-5",
        motif: "Correction après versement",
      }).success,
    ).toBe(false);
  });
});

describe("contexte de la fiche", () => {
  it("verrouille le solde dès qu'un versement existe", () => {
    const commun = {
      id: "m",
      nom: "ABENA",
      prenom: "Paul",
      telephone: "+237699001122",
      dateNaissance: d("1990-03-15"),
      statut: "ACTIF" as const,
      moisAdhesion: d("2027-01-01"),
      soldeOuverture: -4_000,
      suspensions: [],
      estAdmin: false,
      aujourdhui: d("2027-07-15"),
    };
    expect(
      construireContexteFiche({ ...commun, nombreVersements: 0 }).verrouille,
    ).toBe(false);
    const verrouille = construireContexteFiche({ ...commun, nombreVersements: 1 });
    expect(verrouille.verrouille).toBe(true);
    expect(verrouille.soldeSens).toBe("avance");
    expect(verrouille.soldeMontant).toBe("4000");
    expect(verrouille.soldeLibelle).toBe("4\u00A0000\u00A0FCFA d'avance");
    expect(verrouille.naissance).toEqual({ jour: "15", mois: "3", annee: "1990" });
  });
});
