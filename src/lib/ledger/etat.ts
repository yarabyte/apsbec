import { estEchue, indexMois, moisCivil } from "./civil";
import {
  estDansAdhesion,
  estMoisSuspendu,
  genererEcheances,
  tarifEnVigueur,
} from "./echeances";
import { avecReste, imputer } from "./imputer";
import type {
  CelluleGrille,
  EcheanceAvecReste,
  EntreeLedger,
  EtatLedger,
  Pastille,
  StatutMois,
} from "./types";

function plafond(numerateur: number, denominateur: number): number {
  if (numerateur <= 0 || denominateur <= 0) return 0;
  return Math.floor((numerateur + denominateur - 1) / denominateur);
}

function horizonEtat(
  dateRef: Date,
  echeances: EcheanceAvecReste[],
): { annee: number; mois: number } {
  const reference = moisCivil(dateRef);
  let horizon = { annee: reference.annee, mois: 12 };

  for (const echeance of echeances) {
    if (echeance.type !== "MENSUALITE") continue;
    if (echeance.annee === null || echeance.mois === null) continue;
    const mois = { annee: echeance.annee, mois: echeance.mois };
    if (indexMois(mois.annee, mois.mois) > indexMois(horizon.annee, horizon.mois)) {
      horizon = mois;
    }
  }

  if (indexMois(reference.annee, reference.mois) > indexMois(horizon.annee, horizon.mois)) {
    horizon = reference;
  }

  return horizon;
}

function celluleVide(
  annee: number,
  mois: number,
  statut: StatutMois,
): CelluleGrille {
  return { annee, mois, statut, montantPaye: 0, montant: 0, reste: 0 };
}

function statutMois(
  echeance: EcheanceAvecReste,
  dateRef: Date,
  indexReference: number,
): StatutMois {
  if (echeance.montant > 0 && echeance.reste <= 0) return "PAYE";
  if (echeance.paye > 0) return "PARTIEL";
  if (
    echeance.annee !== null &&
    echeance.mois !== null &&
    indexMois(echeance.annee, echeance.mois) > indexReference
  ) {
    return "FUTUR";
  }
  if (estEchue(echeance.dateEchue, dateRef)) return "EN_RETARD";
  return "DU";
}

export function etat(entree: EntreeLedger & { dateRef: Date }): EtatLedger {
  const resultat = imputer(entree);
  const reference = moisCivil(entree.dateRef);
  const horizon = horizonEtat(entree.dateRef, resultat.echeances);
  const echeances = avecReste(
    genererEcheances(
      entree.membre,
      entree.suspensions,
      entree.tarifs,
      entree.reglages,
      new Date(Date.UTC(horizon.annee, horizon.mois - 1, 1)),
    ),
    resultat.imputations,
  );

  let montantDu = 0;
  let horsInscription = 0;
  for (const echeance of echeances) {
    if (!estEchue(echeance.dateEchue, entree.dateRef)) continue;
    montantDu += echeance.reste;
    if (echeance.type !== "INSCRIPTION") horsInscription += echeance.reste;
  }

  const mensualite = tarifEnVigueur(
    entree.tarifs,
    "MENSUALITE",
    entree.dateRef,
  ).montant;
  const retardMois = plafond(horsInscription, mensualite);

  let pastille: Pastille;
  if (montantDu === 0) pastille = "A_JOUR";
  else if (retardMois >= entree.reglages.seuilRetardMois) pastille = "RETARD";
  else pastille = "ALERTE";

  const indexReference = indexMois(reference.annee, reference.mois);
  const futures = echeances
    .filter(
      (echeance) =>
        echeance.type === "MENSUALITE" &&
        echeance.annee !== null &&
        echeance.mois !== null &&
        indexMois(echeance.annee, echeance.mois) > indexReference,
    )
    .sort(
      (a, b) =>
        indexMois(a.annee ?? 0, a.mois ?? 0) - indexMois(b.annee ?? 0, b.mois ?? 0),
    );

  let avanceMois = 0;
  let avancePartielle = 0;
  for (const echeance of futures) {
    if (echeance.paye <= 0) break;
    if (echeance.reste <= 0) {
      avanceMois += 1;
      continue;
    }
    avancePartielle = echeance.paye;
    break;
  }

  const inscription = echeances.find(
    (echeance) => echeance.type === "INSCRIPTION" && echeance.annee === reference.annee,
  );
  const inscriptionAnneePayee = inscription !== undefined && inscription.reste <= 0;

  const parMois = new Map<number, EcheanceAvecReste>();
  for (const echeance of echeances) {
    if (echeance.type !== "MENSUALITE" || echeance.annee !== reference.annee) continue;
    if (echeance.mois === null) continue;
    parMois.set(echeance.mois, echeance);
  }

  const grille: CelluleGrille[] = [];
  for (let mois = 1; mois <= 12; mois += 1) {
    if (!estDansAdhesion(entree.membre, reference.annee, mois)) {
      grille.push(celluleVide(reference.annee, mois, "HORS_ADHESION"));
      continue;
    }
    if (estMoisSuspendu(entree.suspensions, reference.annee, mois)) {
      grille.push(celluleVide(reference.annee, mois, "SUSPENDU"));
      continue;
    }

    const echeance = parMois.get(mois);
    if (!echeance) {
      const futur = indexMois(reference.annee, mois) > indexReference;
      grille.push(celluleVide(reference.annee, mois, futur ? "FUTUR" : "DU"));
      continue;
    }

    grille.push({
      annee: reference.annee,
      mois,
      statut: statutMois(echeance, entree.dateRef, indexReference),
      montantPaye: echeance.paye,
      montant: echeance.montant,
      reste: echeance.reste,
    });
  }

  return {
    montantDu,
    retardMois,
    avanceMois,
    avancePartielle,
    inscriptionAnneePayee,
    pastille,
    grille,
  };
}
