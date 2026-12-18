import {
  cleJour,
  comparerMois,
  dateDuMois,
  indexMois,
  moisCivil,
  type MoisCivil,
} from "./civil";
import { genererEcheances, moisActifs, prochainMoisActif } from "./echeances";
import type {
  EcheanceAvecReste,
  EcheanceLedger,
  EntreeLedger,
  ImputationLedger,
  MembreLedger,
  ResultatImputation,
  ResultatSimulation,
  SuspensionLedger,
  VersementLedger,
} from "./types";

type EcheanceMutable = EcheanceLedger & { paye: number; reste: number };

type Repartition = {
  imputations: ImputationLedger[];
  nonImpute: number;
  resteEnSuspens: number;
  aEtendre: boolean;
};

export function avecReste(
  echeances: EcheanceLedger[],
  imputations: ImputationLedger[],
): EcheanceAvecReste[] {
  const payes = new Map<string, number>();
  for (const ligne of imputations) {
    payes.set(ligne.cleEcheance, (payes.get(ligne.cleEcheance) ?? 0) + ligne.montant);
  }

  return echeances.map((echeance) => {
    const paye = payes.get(echeance.cle) ?? 0;
    return { ...echeance, paye, reste: echeance.montant - paye };
  });
}

function comparerVersements(a: VersementLedger, b: VersementLedger): number {
  const jour = cleJour(a.date) - cleJour(b.date);
  if (jour !== 0) return jour;
  return a.createdAt.getTime() - b.createdAt.getTime();
}

function versementsEffectifs(entree: EntreeLedger): VersementLedger[] {
  const tries = entree.versements
    .filter((versement) => versement.montant > 0)
    .map((versement) => ({ ...versement }))
    .sort(comparerVersements);

  if (entree.membre.soldeOuverture < 0) {
    tries.unshift({
      id: "ouverture",
      date: dateDuMois(moisCivil(entree.membre.moisAdhesion)),
      createdAt: new Date(0),
      montant: -entree.membre.soldeOuverture,
    });
  }

  return tries;
}

function horizonInitial(
  membre: EntreeLedger["membre"],
  versements: VersementLedger[],
): MoisCivil {
  let horizon = moisCivil(membre.moisAdhesion);
  for (const versement of versements) {
    const mois = moisCivil(versement.date);
    if (comparerMois(mois, horizon) > 0) horizon = mois;
  }
  return horizon;
}

function indexEcheance(
  echeance: EcheanceLedger,
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
): number | null {
  if (echeance.type === "OUVERTURE") {
    const adhesion = moisCivil(membre.moisAdhesion);
    return indexMois(adhesion.annee, adhesion.mois);
  }

  if (echeance.type === "INSCRIPTION") {
    if (echeance.annee === null) return null;
    const premier = moisActifs(membre, suspensions, echeance.annee)[0];
    if (premier === undefined) return null;
    return indexMois(echeance.annee, premier);
  }

  if (echeance.annee === null || echeance.mois === null) return null;
  return indexMois(echeance.annee, echeance.mois);
}

function categorie(
  echeance: EcheanceLedger,
  annee: number,
  mois: number,
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
): "a" | "b" | "c" {
  if (echeance.type === "INSCRIPTION" && echeance.annee === annee) return "a";
  const idx = indexEcheance(echeance, membre, suspensions);
  const limite = indexMois(annee, mois);
  if (idx === null || idx <= limite) return "b";
  return "c";
}

function repartir(
  echeances: EcheanceMutable[],
  versements: VersementLedger[],
  entree: EntreeLedger,
  peutEtendre: boolean,
): Repartition {
  const imputations: ImputationLedger[] = [];
  let nonImpute = 0;
  let resteEnSuspens = 0;

  for (const versement of versements) {
    let reste = versement.montant;
    const { annee, mois } = moisCivil(versement.date);

    const prendre = (echeance: EcheanceMutable) => {
      if (reste <= 0 || echeance.reste <= 0) return;
      const montant = Math.min(reste, echeance.reste);
      echeance.reste -= montant;
      echeance.paye += montant;
      reste -= montant;
      imputations.push({
        versementId: versement.id,
        cleEcheance: echeance.cle,
        type: echeance.type,
        annee: echeance.annee,
        mois: echeance.mois,
        montant,
      });
    };

    for (const etape of ["a", "b", "c"] as const) {
      if (reste <= 0) break;
      for (const echeance of echeances) {
        if (reste <= 0) break;
        if (
          categorie(echeance, annee, mois, entree.membre, entree.suspensions) !==
          etape
        ) {
          continue;
        }
        prendre(echeance);
      }
    }

    if (reste > 0) {
      if (peutEtendre) resteEnSuspens += reste;
      else nonImpute += reste;
    }
  }

  return {
    imputations,
    nonImpute,
    resteEnSuspens,
    aEtendre: resteEnSuspens > 0,
  };
}

function publier(
  generees: EcheanceLedger[],
  repartition: Repartition,
  nonImpute: number,
): ResultatImputation {
  return {
    imputations: repartition.imputations,
    echeances: avecReste(generees, repartition.imputations),
    nonImpute,
  };
}

export function imputer(entree: EntreeLedger): ResultatImputation {
  const versements = versementsEffectifs(entree);
  let horizon = horizonInitial(entree.membre, versements);

  if (versements.length === 0) {
    const generees = genererEcheances(
      entree.membre,
      entree.suspensions,
      entree.tarifs,
      entree.reglages,
      dateDuMois(horizon),
    );
    return { imputations: [], echeances: avecReste(generees, []), nonImpute: 0 };
  }

  let restePrecedent = Number.POSITIVE_INFINITY;

  for (;;) {
    const generees = genererEcheances(
      entree.membre,
      entree.suspensions,
      entree.tarifs,
      entree.reglages,
      dateDuMois(horizon),
    );
    const travail: EcheanceMutable[] = generees.map((echeance) => ({
      ...echeance,
      paye: 0,
      reste: echeance.montant,
    }));
    const suivant = prochainMoisActif(entree.membre, entree.suspensions, horizon);
    const tentative = repartir(travail, versements, entree, suivant !== null);

    if (!tentative.aEtendre) {
      return publier(generees, tentative, tentative.nonImpute);
    }

    if (tentative.resteEnSuspens >= restePrecedent || suivant === null) {
      return publier(
        generees,
        tentative,
        tentative.nonImpute + tentative.resteEnSuspens,
      );
    }

    restePrecedent = tentative.resteEnSuspens;
    horizon = suivant;
  }
}

export function simulerVersement(
  entree: EntreeLedger,
  nouveauVersement: VersementLedger,
): ResultatSimulation {
  const resultat = imputer({
    ...entree,
    versements: [...entree.versements, nouveauVersement],
  });
  const imputations = resultat.imputations.filter(
    (ligne) => ligne.versementId === nouveauVersement.id,
  );
  const impute = imputations.reduce((somme, ligne) => somme + ligne.montant, 0);

  return {
    imputations,
    echeances: resultat.echeances,
    nonImpute: nouveauVersement.montant - impute,
  };
}
