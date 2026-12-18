import { describe, expect, it } from "vitest";
import {
  etat,
  genererEcheances,
  imputer,
  moisActifs,
  simulerVersement,
  tarifEnVigueur,
  type CelluleGrille,
  type EntreeLedger,
  type ImputationLedger,
  type MembreLedger,
  type ResultatImputation,
  type TarifLedger,
  type VersementLedger,
} from ".";

const REGLAGES = { jourLimite: 10, seuilRetardMois: 2 };

const TARIFS: TarifLedger[] = [
  { type: "INSCRIPTION", montant: 5_000, dateEffet: d("2020-01-01") },
  { type: "MENSUALITE", montant: 2_000, dateEffet: d("2020-01-01") },
];

function d(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function versement(
  id: string,
  date: string,
  montant: number,
  createdAt?: string,
): VersementLedger {
  return {
    id,
    date: d(date),
    createdAt: createdAt ? new Date(createdAt) : new Date(`${date}T12:00:00.000Z`),
    montant,
  };
}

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

function projection(lignes: ImputationLedger[]) {
  return lignes.map((ligne) => ({
    versementId: ligne.versementId,
    type: ligne.type,
    annee: ligne.annee,
    mois: ligne.mois,
    montant: ligne.montant,
  }));
}

function cellule(grille: CelluleGrille[], mois: number): CelluleGrille {
  const trouvee = grille.find((item) => item.mois === mois);
  if (!trouvee) throw new Error(`Mois ${mois} absent de la grille.`);
  return trouvee;
}

function verifierConservation(resultat: ResultatImputation, source: EntreeLedger) {
  const credit = source.membre.soldeOuverture < 0 ? -source.membre.soldeOuverture : 0;
  const verse =
    source.versements.reduce((somme, ligne) => somme + ligne.montant, 0) + credit;
  const impute = resultat.imputations.reduce((somme, ligne) => somme + ligne.montant, 0);
  expect(impute + resultat.nonImpute).toBe(verse);

  const parCle = new Map<string, number>();
  for (const ligne of resultat.imputations) {
    parCle.set(ligne.cleEcheance, (parCle.get(ligne.cleEcheance) ?? 0) + ligne.montant);
  }
  for (const echeance of resultat.echeances) {
    expect(echeance.paye + echeance.reste).toBe(echeance.montant);
    expect(parCle.get(echeance.cle) ?? 0).toBe(echeance.paye);
  }
  for (const cle of parCle.keys()) {
    expect(resultat.echeances.some((echeance) => echeance.cle === cle)).toBe(true);
  }
}

describe("tarif et mois actifs", () => {
  it("retient le tarif le plus récent déjà en vigueur au 1er du mois", () => {
    const tarifs: TarifLedger[] = [
      ...TARIFS,
      { type: "MENSUALITE", montant: 2_500, dateEffet: d("2027-07-01") },
    ];

    expect(tarifEnVigueur(tarifs, "MENSUALITE", d("2027-06-15")).montant).toBe(2_000);
    expect(tarifEnVigueur(tarifs, "MENSUALITE", d("2027-07-01")).montant).toBe(2_500);
    expect(tarifEnVigueur(tarifs, "INSCRIPTION", d("2027-08-01")).montant).toBe(5_000);
  });

  it("ignore les mois avant l'adhésion, après la démission et pendant une suspension", () => {
    const personne = membre({ moisDemission: d("2027-08-01") });
    const suspensions = [
      { moisDebut: d("2027-03-01"), moisFin: d("2027-05-01") as Date | null },
    ];

    expect(moisActifs(personne, suspensions, 2026)).toEqual([]);
    expect(moisActifs(personne, suspensions, 2027)).toEqual([1, 2, 6, 7, 8]);
    expect(
      moisActifs(personne, [{ moisDebut: d("2027-03-01"), moisFin: null }], 2027),
    ).toEqual([1, 2]);
  });
});

describe("exemples chiffrés", () => {
  it("cas A — 10 000 le 5 mars couvre l'inscription, janvier, février et 1 000 sur mars", () => {
    const source = entree({
      membre: membre({
        dateDemande: d("2026-01-01"),
        moisAdhesion: d("2026-01-01"),
      }),
      versements: [
        versement("p2026", "2026-01-15", 29_000),
        versement("mars", "2027-03-05", 10_000),
      ],
    });

    const resultat = imputer(source);
    verifierConservation(resultat, source);

    const annee2026 = resultat.imputations.filter((ligne) => ligne.versementId === "p2026");
    expect(annee2026.reduce((somme, ligne) => somme + ligne.montant, 0)).toBe(29_000);
    expect(annee2026.some((ligne) => ligne.annee === 2027)).toBe(false);

    expect(
      projection(resultat.imputations.filter((ligne) => ligne.versementId === "mars")),
    ).toEqual([
      { versementId: "mars", type: "INSCRIPTION", annee: 2027, mois: null, montant: 5_000 },
      { versementId: "mars", type: "MENSUALITE", annee: 2027, mois: 1, montant: 2_000 },
      { versementId: "mars", type: "MENSUALITE", annee: 2027, mois: 2, montant: 2_000 },
      { versementId: "mars", type: "MENSUALITE", annee: 2027, mois: 3, montant: 1_000 },
    ]);

    const situation = etat({ ...source, dateRef: d("2027-03-05") });
    expect(situation.montantDu).toBe(0);
    expect(situation.retardMois).toBe(0);
    expect(situation.avanceMois).toBe(0);
    expect(situation.avancePartielle).toBe(0);
    expect(situation.inscriptionAnneePayee).toBe(true);
    expect(situation.pastille).toBe("A_JOUR");
    expect(cellule(situation.grille, 3)).toMatchObject({
      statut: "PARTIEL",
      montantPaye: 1_000,
      reste: 1_000,
    });

    const avant = entree({ ...source, versements: source.versements.slice(0, 1) });
    const simulation = simulerVersement(avant, source.versements[1]!);
    expect(projection(simulation.imputations)).toEqual(
      projection(resultat.imputations.filter((ligne) => ligne.versementId === "mars")),
    );
    expect(simulation.nonImpute).toBe(0);
  });

  it("cas B — 12 000 le 20 octobre avancent jusqu'à février 2028", () => {
    const source = entree({
      versements: [
        versement("jan", "2027-01-10", 25_000),
        versement("oct", "2027-10-20", 12_000),
      ],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(
      projection(resultat.imputations.filter((ligne) => ligne.versementId === "oct")),
    ).toEqual([
      { versementId: "oct", type: "MENSUALITE", annee: 2027, mois: 11, montant: 2_000 },
      { versementId: "oct", type: "MENSUALITE", annee: 2027, mois: 12, montant: 2_000 },
      { versementId: "oct", type: "INSCRIPTION", annee: 2028, mois: null, montant: 5_000 },
      { versementId: "oct", type: "MENSUALITE", annee: 2028, mois: 1, montant: 2_000 },
      { versementId: "oct", type: "MENSUALITE", annee: 2028, mois: 2, montant: 1_000 },
    ]);
    expect(
      resultat.imputations.find((ligne) => ligne.annee === 2027 && ligne.mois === 10)
        ?.versementId,
    ).toBe("jan");

    const fevrier = resultat.echeances.find((echeance) => echeance.cle === "mensualite-2028-02");
    const inscription2028 = resultat.echeances.find(
      (echeance) => echeance.cle === "inscription-2028",
    );
    expect(fevrier).toMatchObject({ paye: 1_000, reste: 1_000 });
    expect(inscription2028).toMatchObject({ paye: 5_000, reste: 0 });

    const situation = etat({ ...source, dateRef: d("2027-10-20") });
    expect(situation.montantDu).toBe(0);
    expect(situation.pastille).toBe("A_JOUR");
    expect(situation.avanceMois).toBe(3);
    expect(situation.avancePartielle).toBe(1_000);
    expect(situation.inscriptionAnneePayee).toBe(true);
    expect(cellule(situation.grille, 10).statut).toBe("PAYE");
    expect(cellule(situation.grille, 11)).toMatchObject({
      statut: "PAYE",
      montantPaye: 2_000,
    });
    expect(cellule(situation.grille, 12)).toMatchObject({
      statut: "PAYE",
      montantPaye: 2_000,
    });
  });

  it("cas C — l'inscription 2027 passe avant le solde d'ouverture", () => {
    const source = entree({
      membre: membre({ soldeOuverture: 6_000 }),
      versements: [versement("jan", "2027-01-20", 7_000)],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(projection(resultat.imputations)).toEqual([
      { versementId: "jan", type: "INSCRIPTION", annee: 2027, mois: null, montant: 5_000 },
      { versementId: "jan", type: "OUVERTURE", annee: null, mois: null, montant: 2_000 },
    ]);
    expect(resultat.echeances.map((echeance) => echeance.cle)).toEqual([
      "ouverture",
      "inscription-2027",
      "mensualite-2027-01",
    ]);
    expect(resultat.echeances.find((echeance) => echeance.cle === "ouverture")).toMatchObject({
      paye: 2_000,
      reste: 4_000,
    });
    expect(
      resultat.echeances.find((echeance) => echeance.cle === "mensualite-2027-01"),
    ).toMatchObject({ paye: 0, reste: 2_000 });

    const situation = etat({ ...source, dateRef: d("2027-01-20") });
    expect(situation.montantDu).toBe(6_000);
    expect(situation.retardMois).toBe(3);
    expect(situation.pastille).toBe("RETARD");
    expect(situation.inscriptionAnneePayee).toBe(true);
    expect(cellule(situation.grille, 1)).toMatchObject({
      statut: "EN_RETARD",
      montantPaye: 0,
      reste: 2_000,
    });
  });

  it("cas D — suspension de janvier à juin, reprise en juillet", () => {
    const source = entree({
      suspensions: [{ moisDebut: d("2027-01-01"), moisFin: d("2027-06-01") }],
    });
    const situation = etat({ ...source, dateRef: d("2027-07-15") });

    expect(situation.montantDu).toBe(7_000);
    expect(situation.retardMois).toBe(1);
    expect(situation.pastille).toBe("ALERTE");
    expect(situation.inscriptionAnneePayee).toBe(false);
    for (let mois = 1; mois <= 6; mois += 1) {
      expect(cellule(situation.grille, mois).statut).toBe("SUSPENDU");
    }
    expect(cellule(situation.grille, 7)).toMatchObject({
      statut: "EN_RETARD",
      montantPaye: 0,
      reste: 2_000,
    });
    expect(cellule(situation.grille, 8).statut).toBe("FUTUR");
  });

  it("cas E — nouveau membre du 15 mars : inscription, mars et avril", () => {
    const personne = membre({
      estNouveau: true,
      dateDemande: d("2027-03-15"),
      moisAdhesion: d("2027-03-01"),
    });
    const source = entree({
      membre: personne,
      versements: [versement("adhesion", "2027-03-15", 9_000)],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(projection(resultat.imputations)).toEqual([
      {
        versementId: "adhesion",
        type: "INSCRIPTION",
        annee: 2027,
        mois: null,
        montant: 5_000,
      },
      { versementId: "adhesion", type: "MENSUALITE", annee: 2027, mois: 3, montant: 2_000 },
      { versementId: "adhesion", type: "MENSUALITE", annee: 2027, mois: 4, montant: 2_000 },
    ]);

    const echeances = genererEcheances(
      personne,
      [],
      TARIFS,
      REGLAGES,
      d("2027-04-01"),
    );
    expect(
      echeances.find((echeance) => echeance.type === "INSCRIPTION")?.dateEchue.toISOString(),
    ).toBe("2027-03-25T00:00:00.000Z");
    expect(echeances.find((echeance) => echeance.mois === 3)?.dateEchue.toISOString()).toBe(
      "2027-03-25T00:00:00.000Z",
    );
    expect(echeances.find((echeance) => echeance.mois === 4)?.dateEchue.toISOString()).toBe(
      "2027-04-11T00:00:00.000Z",
    );

    const situation = etat({ ...source, dateRef: d("2027-03-15") });
    expect(situation.montantDu).toBe(0);
    expect(situation.avanceMois).toBe(1);
    expect(situation.avancePartielle).toBe(0);
    expect(situation.pastille).toBe("A_JOUR");
    expect(situation.inscriptionAnneePayee).toBe(true);
    expect(cellule(situation.grille, 1).statut).toBe("HORS_ADHESION");
    expect(cellule(situation.grille, 3).statut).toBe("PAYE");
    expect(cellule(situation.grille, 4).statut).toBe("PAYE");

    const sansVersement = entree({ membre: personne });
    expect(etat({ ...sansVersement, dateRef: d("2027-03-24") }).montantDu).toBe(0);
    const aEcheance = etat({ ...sansVersement, dateRef: d("2027-03-25") });
    expect(aEcheance.montantDu).toBe(7_000);
    expect(aEcheance.retardMois).toBe(1);
  });

  it("cas F — après annulation, au 1er avril l'inscription et mars sont dus", () => {
    const personne = membre({
      estNouveau: true,
      dateDemande: d("2027-03-15"),
      moisAdhesion: d("2027-03-01"),
    });
    const situation = etat({
      ...entree({ membre: personne }),
      dateRef: d("2027-04-01"),
    });

    expect(situation.montantDu).toBe(7_000);
    expect(situation.retardMois).toBe(1);
    expect(situation.pastille).toBe("ALERTE");
    expect(situation.inscriptionAnneePayee).toBe(false);
    expect(cellule(situation.grille, 3)).toMatchObject({
      statut: "EN_RETARD",
      reste: 2_000,
    });
    expect(cellule(situation.grille, 4).statut).not.toBe("EN_RETARD");
    expect(cellule(situation.grille, 4)).toMatchObject({ statut: "DU", montantPaye: 0 });
  });
});

describe("règles complémentaires", () => {
  it("laisse un mois partiellement payé après un versement de 1 500", () => {
    const source = entree({
      versements: [
        versement("inscription", "2027-01-03", 5_000),
        versement("partiel", "2027-01-05", 1_500),
      ],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(
      projection(resultat.imputations.filter((ligne) => ligne.versementId === "partiel")),
    ).toEqual([
      { versementId: "partiel", type: "MENSUALITE", annee: 2027, mois: 1, montant: 1_500 },
    ]);
    expect(
      resultat.echeances.find((echeance) => echeance.cle === "mensualite-2027-01"),
    ).toMatchObject({ paye: 1_500, reste: 500 });

    const situation = etat({ ...source, dateRef: d("2027-01-05") });
    expect(cellule(situation.grille, 1)).toMatchObject({
      statut: "PARTIEL",
      montantPaye: 1_500,
      reste: 500,
    });
  });

  it("calcule un état avant la date d'effet du premier tarif", () => {
    const tarifs: TarifLedger[] = [
      { type: "INSCRIPTION", montant: 5_000, dateEffet: d("2027-01-01") },
      { type: "MENSUALITE", montant: 2_000, dateEffet: d("2027-01-01") },
    ];
    expect(tarifEnVigueur(tarifs, "MENSUALITE", d("2026-12-01")).montant).toBe(
      2_000,
    );

    const situation = etat({
      membre: membre({
        dateDemande: d("2026-12-17"),
        moisAdhesion: d("2026-12-01"),
        estNouveau: true,
      }),
      suspensions: [],
      versements: [],
      tarifs,
      reglages: REGLAGES,
      dateRef: d("2026-12-17"),
    });

    expect(situation.montantDu).toBe(0);
    expect(situation.pastille).toBe("A_JOUR");
    expect(cellule(situation.grille, 12).statut).toBe("DU");
  });

  it("bascule le mois en cours au lendemain du jour limite", () => {
    const source = entree({
      versements: [versement("prep", "2027-01-05", 9_000)],
    });

    const le10 = etat({ ...source, dateRef: d("2027-03-10") });
    expect(cellule(le10.grille, 3).statut).toBe("DU");
    expect(le10.montantDu).toBe(0);
    expect(le10.pastille).toBe("A_JOUR");

    const le11 = etat({ ...source, dateRef: d("2027-03-11") });
    expect(cellule(le11.grille, 3)).toMatchObject({
      statut: "EN_RETARD",
      montantPaye: 0,
      reste: 2_000,
    });
    expect(le11.montantDu).toBe(2_000);
    expect(le11.retardMois).toBe(1);
    expect(le11.pastille).toBe("ALERTE");

    const encoreLe10 = etat({
      ...source,
      dateRef: new Date("2027-03-10T22:30:00.000Z"),
    });
    expect(cellule(encoreLe10.grille, 3).statut).not.toBe("EN_RETARD");

    const dejaLe11 = etat({
      ...source,
      dateRef: new Date("2027-03-10T23:30:00.000Z"),
    });
    expect(cellule(dejaLe11.grille, 3).statut).toBe("EN_RETARD");
  });

  it("applique 2 000 en juin et 2 500 à partir du 1er juillet 2027", () => {
    const tarifs: TarifLedger[] = [
      ...TARIFS,
      { type: "MENSUALITE", montant: 2_500, dateEffet: d("2027-07-01") },
    ];
    const echeances = genererEcheances(
      membre(),
      [],
      tarifs,
      REGLAGES,
      d("2027-07-01"),
    );
    expect(echeances.find((echeance) => echeance.mois === 6)?.montant).toBe(2_000);
    expect(echeances.find((echeance) => echeance.mois === 7)?.montant).toBe(2_500);

    const source = entree({
      tarifs,
      versements: [versement("annee", "2027-01-10", 19_500)],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);
    expect(resultat.echeances.find((echeance) => echeance.mois === 6)).toMatchObject({
      montant: 2_000,
      paye: 2_000,
      reste: 0,
    });
    expect(resultat.echeances.find((echeance) => echeance.mois === 7)).toMatchObject({
      montant: 2_500,
      paye: 2_500,
      reste: 0,
    });
    expect(resultat.echeances.find((echeance) => echeance.mois === 8)).toBeUndefined();
    expect(resultat.nonImpute).toBe(0);
  });

  it("ne change aucun montant déjà passé si la mensualité passe à 2 500 au 1er du mois prochain", () => {
    const moisProchain = d("2027-04-01");
    const versements = [versement("paye", "2027-03-05", 9_000)];
    const avant = imputer(entree({ versements }));
    const tarifs: TarifLedger[] = [
      ...TARIFS,
      { type: "MENSUALITE", montant: 2_500, dateEffet: moisProchain },
    ];
    const apres = imputer(entree({ versements, tarifs }));

    expect(projection(apres.imputations)).toEqual(projection(avant.imputations));
    for (const mois of [1, 2, 3]) {
      expect(
        apres.echeances.find(
          (echeance) => echeance.type === "MENSUALITE" && echeance.mois === mois,
        )?.montant,
      ).toBe(2_000);
    }

    const echeances = genererEcheances(
      membre(),
      [],
      tarifs,
      REGLAGES,
      moisProchain,
    );
    expect(
      echeances.find((echeance) => echeance.type === "MENSUALITE" && echeance.mois === 4)
        ?.montant,
    ).toBe(2_500);
  });

  it("saute mars, avril et mai lorsqu'une avance croise la suspension", () => {
    const source = entree({
      suspensions: [{ moisDebut: d("2027-03-01"), moisFin: d("2027-05-01") }],
      versements: [versement("avance", "2027-01-15", 11_000)],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(projection(resultat.imputations)).toEqual([
      { versementId: "avance", type: "INSCRIPTION", annee: 2027, mois: null, montant: 5_000 },
      { versementId: "avance", type: "MENSUALITE", annee: 2027, mois: 1, montant: 2_000 },
      { versementId: "avance", type: "MENSUALITE", annee: 2027, mois: 2, montant: 2_000 },
      { versementId: "avance", type: "MENSUALITE", annee: 2027, mois: 6, montant: 2_000 },
    ]);
    expect(resultat.echeances.some((echeance) => echeance.mois === 3)).toBe(false);
    expect(resultat.echeances.some((echeance) => echeance.mois === 4)).toBe(false);
    expect(resultat.echeances.some((echeance) => echeance.mois === 5)).toBe(false);
  });

  it("arrête les échéances en mai et renvoie l'excédent", () => {
    const personne = membre({ moisDemission: d("2027-05-01") });
    const echeances = genererEcheances(personne, [], TARIFS, REGLAGES, d("2027-12-01"));
    expect(
      echeances.filter((echeance) => echeance.type === "MENSUALITE").map((echeance) => echeance.mois),
    ).toEqual([1, 2, 3, 4, 5]);

    const sansPaiement = etat({
      ...entree({ membre: personne }),
      dateRef: d("2027-06-15"),
    });
    expect(sansPaiement.montantDu).toBe(15_000);
    expect(cellule(sansPaiement.grille, 5).statut).toBe("EN_RETARD");
    expect(cellule(sansPaiement.grille, 6).statut).toBe("HORS_ADHESION");

    const source = entree({
      membre: personne,
      versements: [versement("trop", "2027-03-01", 20_000)],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);
    expect(resultat.imputations.reduce((somme, ligne) => somme + ligne.montant, 0)).toBe(
      15_000,
    );
    expect(resultat.nonImpute).toBe(5_000);
    expect(resultat.echeances.some((echeance) => (echeance.mois ?? 0) > 5)).toBe(false);
  });

  it("arrête l'avance quand une suspension sans fin couvre tout le futur", () => {
    const source = entree({
      suspensions: [{ moisDebut: d("2027-03-01"), moisFin: null }],
      versements: [versement("gros", "2027-01-10", 20_000)],
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(resultat.imputations.reduce((somme, ligne) => somme + ligne.montant, 0)).toBe(9_000);
    expect(resultat.nonImpute).toBe(11_000);
    expect(resultat.echeances.some((echeance) => (echeance.mois ?? 0) >= 3)).toBe(false);
  });

  it("rejoue sans un versement annulé comme s'il n'avait jamais existé", () => {
    const v1 = versement("v1", "2027-01-05", 5_000);
    const v2 = versement("v2", "2027-01-06", 2_000);
    const v3 = versement("v3", "2027-01-07", 2_000);
    const avec = entree({ versements: [v1, v2, v3] });
    const sans = entree({ versements: [v1, v3] });

    const complet = imputer(avec);
    const jamais = imputer(sans);
    const rejoue = imputer({
      ...avec,
      versements: avec.versements.filter((ligne) => ligne.id !== "v2"),
    });

    expect(projection(complet.imputations)).toEqual([
      { versementId: "v1", type: "INSCRIPTION", annee: 2027, mois: null, montant: 5_000 },
      { versementId: "v2", type: "MENSUALITE", annee: 2027, mois: 1, montant: 2_000 },
      { versementId: "v3", type: "MENSUALITE", annee: 2027, mois: 2, montant: 2_000 },
    ]);
    expect(projection(jamais.imputations)).toEqual([
      { versementId: "v1", type: "INSCRIPTION", annee: 2027, mois: null, montant: 5_000 },
      { versementId: "v3", type: "MENSUALITE", annee: 2027, mois: 1, montant: 2_000 },
    ]);
    expect(rejoue).toEqual(jamais);
    expect(projection(rejoue.imputations)).not.toEqual(projection(complet.imputations));
  });

  it("sert le versement saisi le plus tôt quand deux tombent le même jour", () => {
    const soir = versement("soir", "2027-02-01", 2_000, "2027-02-01T18:00:00.000Z");
    const matin = versement("matin", "2027-02-01", 5_000, "2027-02-01T08:00:00.000Z");
    const resultat = imputer(entree({ versements: [soir, matin] }));

    expect(projection(resultat.imputations)).toEqual([
      { versementId: "matin", type: "INSCRIPTION", annee: 2027, mois: null, montant: 5_000 },
      { versementId: "soir", type: "MENSUALITE", annee: 2027, mois: 1, montant: 2_000 },
    ]);
  });

  it("impute un solde d'ouverture négatif d'abord sur l'inscription", () => {
    const source = entree({
      membre: membre({ soldeOuverture: -4_000, moisAdhesion: d("2027-01-01") }),
    });
    const resultat = imputer(source);
    verifierConservation(resultat, source);

    expect(projection(resultat.imputations)).toEqual([
      {
        versementId: "ouverture",
        type: "INSCRIPTION",
        annee: 2027,
        mois: null,
        montant: 4_000,
      },
    ]);
    expect(resultat.imputations.some((ligne) => ligne.type === "MENSUALITE")).toBe(false);
    expect(resultat.echeances.find((echeance) => echeance.type === "INSCRIPTION")).toMatchObject(
      { paye: 4_000, reste: 1_000 },
    );
    expect(
      resultat.echeances
        .filter((echeance) => echeance.type === "MENSUALITE")
        .every((echeance) => echeance.paye === 0),
    ).toBe(true);
    expect(resultat.nonImpute).toBe(0);
  });
});
