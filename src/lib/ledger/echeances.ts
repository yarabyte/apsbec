import {
  ajouterJours,
  cleJour,
  comparerMois,
  dateDuMois,
  indexMois,
  moisCivil,
  moisSuivant,
  type MoisCivil,
} from "./civil";
import type {
  EcheanceLedger,
  MembreLedger,
  ReglagesLedger,
  SuspensionLedger,
  TarifLedger,
  TypeTarif,
} from "./types";

const GARDE_CALENDRIER = 12_000;

export function tarifEnVigueur(
  tarifs: readonly TarifLedger[],
  type: TypeTarif,
  mois: Date,
): TarifLedger {
  const limite = cleJour(dateDuMois(moisCivil(mois)));
  let choisi: TarifLedger | null = null;
  let cleChoisie = -1;

  for (const tarif of tarifs) {
    if (tarif.type !== type) continue;
    const cle = cleJour(tarif.dateEffet);
    if (cle <= limite && cle >= cleChoisie) {
      choisi = tarif;
      cleChoisie = cle;
    }
  }

  if (choisi) return choisi;

  // Avant le premier tarif saisi (la mise en service date de janvier 2027),
  // on retient le plus ancien connu pour que le mois reste calculable.
  let plusAncien: TarifLedger | null = null;
  let cleAncienne = Number.POSITIVE_INFINITY;
  for (const tarif of tarifs) {
    if (tarif.type !== type) continue;
    const cle = cleJour(tarif.dateEffet);
    if (cle < cleAncienne) {
      plusAncien = tarif;
      cleAncienne = cle;
    }
  }

  if (!plusAncien) {
    const libelle = type === "INSCRIPTION" ? "d'inscription" : "de mensualité";
    throw new Error(`Aucun tarif ${libelle} en vigueur pour ce mois.`);
  }

  return plusAncien;
}

export function estDansAdhesion(
  membre: MembreLedger,
  annee: number,
  mois: number,
): boolean {
  const idx = indexMois(annee, mois);
  const adhesion = moisCivil(membre.moisAdhesion);
  if (idx < indexMois(adhesion.annee, adhesion.mois)) return false;
  if (!membre.moisDemission) return true;

  const demission = moisCivil(membre.moisDemission);
  return idx <= indexMois(demission.annee, demission.mois);
}

export function estMoisSuspendu(
  suspensions: SuspensionLedger[],
  annee: number,
  mois: number,
): boolean {
  const idx = indexMois(annee, mois);
  return suspensions.some((suspension) => {
    const debut = moisCivil(suspension.moisDebut);
    if (idx < indexMois(debut.annee, debut.mois)) return false;
    if (suspension.moisFin === null) return true;
    const fin = moisCivil(suspension.moisFin);
    return idx <= indexMois(fin.annee, fin.mois);
  });
}

export function estMoisActif(
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
  annee: number,
  mois: number,
): boolean {
  return (
    estDansAdhesion(membre, annee, mois) &&
    !estMoisSuspendu(suspensions, annee, mois)
  );
}

export function moisActifs(
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
  annee: number,
): number[] {
  const mois: number[] = [];
  for (let numero = 1; numero <= 12; numero += 1) {
    if (estMoisActif(membre, suspensions, annee, numero)) {
      mois.push(numero);
    }
  }
  return mois;
}

function suspensionSansFinCouvre(
  suspensions: SuspensionLedger[],
  mois: MoisCivil,
): boolean {
  const idx = indexMois(mois.annee, mois.mois);
  return suspensions.some((suspension) => {
    if (suspension.moisFin !== null) return false;
    const debut = moisCivil(suspension.moisDebut);
    return idx >= indexMois(debut.annee, debut.mois);
  });
}

/** Premier mois actif strictement après `apres`, ou null si plus aucune échéance n'est possible. */
export function prochainMoisActif(
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
  apres: MoisCivil,
): MoisCivil | null {
  let cursor = moisSuivant(apres);
  const demission = membre.moisDemission ? moisCivil(membre.moisDemission) : null;

  for (let garde = 0; garde < GARDE_CALENDRIER; garde += 1) {
    if (demission && comparerMois(cursor, demission) > 0) return null;
    if (suspensionSansFinCouvre(suspensions, cursor)) return null;
    if (estMoisActif(membre, suspensions, cursor.annee, cursor.mois)) {
      return cursor;
    }
    cursor = moisSuivant(cursor);
  }

  throw new Error("Aucune échéance future exploitable.");
}

function dateEchueMois(
  membre: MembreLedger,
  reglages: ReglagesLedger,
  annee: number,
  mois: number,
): Date {
  const adhesion = moisCivil(membre.moisAdhesion);
  if (membre.estNouveau && annee === adhesion.annee && mois === adhesion.mois) {
    return ajouterJours(membre.dateDemande, reglages.jourLimite);
  }
  return ajouterJours(dateDuMois({ annee, mois }), reglages.jourLimite);
}

function dateEchueInscription(
  membre: MembreLedger,
  reglages: ReglagesLedger,
  annee: number,
  premierMois: number,
): Date {
  const adhesion = moisCivil(membre.moisAdhesion);
  if (membre.estNouveau && annee === adhesion.annee) {
    return ajouterJours(membre.dateDemande, reglages.jourLimite);
  }
  return dateEchueMois(membre, reglages, annee, premierMois);
}

function montantInscription(
  membre: MembreLedger,
  tarifs: TarifLedger[],
  annee: number,
): number {
  const adhesion = moisCivil(membre.moisAdhesion);
  const moisTarif =
    adhesion.annee === annee ? adhesion : { annee, mois: 1 };
  return tarifEnVigueur(tarifs, "INSCRIPTION", dateDuMois(moisTarif)).montant;
}

function cleTri(
  echeance: EcheanceLedger,
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
): [number, number, number] {
  if (echeance.type === "OUVERTURE") return [0, 0, 0];
  if (echeance.type === "INSCRIPTION" && echeance.annee !== null) {
    const premier = moisActifs(membre, suspensions, echeance.annee)[0] ?? 1;
    return [1, indexMois(echeance.annee, premier), 0];
  }
  return [1, indexMois(echeance.annee ?? 0, echeance.mois ?? 0), 1];
}

export function genererEcheances(
  membre: MembreLedger,
  suspensions: SuspensionLedger[],
  tarifs: TarifLedger[],
  reglages: ReglagesLedger,
  jusquA: Date,
): EcheanceLedger[] {
  const adhesion = moisCivil(membre.moisAdhesion);
  const fin = moisCivil(jusquA);
  const echeances: EcheanceLedger[] = [];

  if (comparerMois(fin, adhesion) < 0) return echeances;

  if (membre.soldeOuverture > 0) {
    echeances.push({
      cle: "ouverture",
      type: "OUVERTURE",
      annee: null,
      mois: null,
      montant: membre.soldeOuverture,
      dateEchue: dateDuMois(adhesion),
    });
  }

  for (let annee = adhesion.annee; annee <= fin.annee; annee += 1) {
    const retenus = moisActifs(membre, suspensions, annee).filter(
      (mois) => indexMois(annee, mois) <= indexMois(fin.annee, fin.mois),
    );
    const premier = retenus[0];
    if (premier === undefined) continue;

    echeances.push({
      cle: `inscription-${annee}`,
      type: "INSCRIPTION",
      annee,
      mois: null,
      montant: montantInscription(membre, tarifs, annee),
      dateEchue: dateEchueInscription(membre, reglages, annee, premier),
    });

    for (const mois of retenus) {
      echeances.push({
        cle: `mensualite-${annee}-${mois.toString().padStart(2, "0")}`,
        type: "MENSUALITE",
        annee,
        mois,
        montant: tarifEnVigueur(tarifs, "MENSUALITE", dateDuMois({ annee, mois }))
          .montant,
        dateEchue: dateEchueMois(membre, reglages, annee, mois),
      });
    }
  }

  echeances.sort((a, b) => {
    const ka = cleTri(a, membre, suspensions);
    const kb = cleTri(b, membre, suspensions);
    for (let i = 0; i < ka.length; i += 1) {
      const delta = (ka[i] ?? 0) - (kb[i] ?? 0);
      if (delta !== 0) return delta;
    }
    return 0;
  });

  return echeances;
}
