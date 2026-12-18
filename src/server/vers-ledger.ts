import { monthKey } from "@/lib/dates";
import { etat } from "@/lib/ledger/etat";
import type {
  EntreeLedger,
  EtatLedger,
  ImputationLedger,
  Pastille,
  ReglagesLedger,
  TarifLedger,
  TypeTarif,
} from "@/lib/ledger/types";
import { CLE_MOIS_REPRISE } from "@/lib/membres/reprise";

export type StatutRoster = "ACTIF" | "SUSPENDU" | "DEMISSIONNAIRE";

export type MembreLigne = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  statut: StatutRoster;
  dateDemande: Date;
  moisAdhesion: Date;
  moisDemission: Date | null;
  soldeOuverture: number;
};

export type SuspensionLigne = {
  membreId: string;
  moisDebut: Date;
  moisFin: Date | null;
};

export type VersementLigne = {
  id: string;
  membreId: string;
  date: Date;
  createdAt: Date;
  montant: number;
};

export type LigneContexte = {
  origine: string;
  type: string | null;
  montant: number | null;
  dateEffet: string | null;
  jourLimite: number | null;
  seuilRetardMois: number | null;
};

export type MembreAvecEtat = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  statut: StatutRoster;
  pastille: Pastille;
  montantDu: number;
  etat: EtatLedger;
};

export type ImputationEnregistree = {
  versementId: string;
  membreId: string;
  echeance: ImputationLedger["type"];
  annee: number | null;
  mois: number | null;
  montant: number;
};

/**
 * Un ancien repris a janvier 2027 comme mois d'adhésion, alors que sa demande
 * n'est pas de ce mois. Un adhérent arrivé en janvier 2027 reste nouveau :
 * son délai court à partir de la date de demande.
 */
export function estNouveauMembre(
  dateDemande: Date,
  moisAdhesion: Date,
): boolean {
  return !(
    monthKey(moisAdhesion) === CLE_MOIS_REPRISE &&
    monthKey(dateDemande) !== CLE_MOIS_REPRISE
  );
}

export function dateIsoCivile(valeur: string): Date {
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})/.exec(valeur);
  if (!correspondance?.[1] || !correspondance[2] || !correspondance[3]) {
    throw new Error("Date invalide.");
  }

  return new Date(
    Date.UTC(
      Number(correspondance[1]),
      Number(correspondance[2]) - 1,
      Number(correspondance[3]),
    ),
  );
}

export function lireContexte(lignes: LigneContexte[]): {
  tarifs: TarifLedger[];
  reglages: ReglagesLedger;
} {
  const tarifs: TarifLedger[] = [];
  let reglages: ReglagesLedger | null = null;

  for (const ligne of lignes) {
    if (ligne.origine === "tarif") {
      if (ligne.type !== "INSCRIPTION" && ligne.type !== "MENSUALITE") {
        throw new Error("Tarif inconnu.");
      }
      if (ligne.montant === null || ligne.dateEffet === null) {
        throw new Error("Tarif incomplet.");
      }
      const type: TypeTarif = ligne.type;
      tarifs.push({
        type,
        montant: Number(ligne.montant),
        dateEffet: dateIsoCivile(ligne.dateEffet),
      });
      continue;
    }

    if (ligne.origine === "reglages") {
      if (ligne.jourLimite === null || ligne.seuilRetardMois === null) {
        throw new Error("Réglages incomplets.");
      }
      reglages = {
        jourLimite: Number(ligne.jourLimite),
        seuilRetardMois: Number(ligne.seuilRetardMois),
      };
    }
  }

  if (!reglages) {
    throw new Error("Réglages introuvables.");
  }

  return { tarifs, reglages };
}

export function entreeLedger(params: {
  membre: MembreLigne;
  suspensions: SuspensionLigne[];
  versements: VersementLigne[];
  tarifs: TarifLedger[];
  reglages: ReglagesLedger;
}): EntreeLedger {
  return {
    membre: {
      dateDemande: params.membre.dateDemande,
      moisAdhesion: params.membre.moisAdhesion,
      moisDemission: params.membre.moisDemission,
      soldeOuverture: params.membre.soldeOuverture,
      estNouveau: estNouveauMembre(
        params.membre.dateDemande,
        params.membre.moisAdhesion,
      ),
    },
    suspensions: params.suspensions.map((suspension) => ({
      moisDebut: suspension.moisDebut,
      moisFin: suspension.moisFin,
    })),
    versements: params.versements.map((versement) => ({
      id: versement.id,
      date: versement.date,
      createdAt: versement.createdAt,
      montant: versement.montant,
    })),
    tarifs: params.tarifs,
    reglages: params.reglages,
  };
}

function indexer<T>(lignes: T[], cle: (ligne: T) => string): Map<string, T[]> {
  const groupes = new Map<string, T[]>();
  for (const ligne of lignes) {
    const id = cle(ligne);
    const existant = groupes.get(id);
    if (existant) existant.push(ligne);
    else groupes.set(id, [ligne]);
  }
  return groupes;
}

export function calculerEtats(
  membres: MembreLigne[],
  suspensions: SuspensionLigne[],
  versements: VersementLigne[],
  tarifs: TarifLedger[],
  reglages: ReglagesLedger,
  dateRef: Date,
): MembreAvecEtat[] {
  const suspensionsParMembre = indexer(suspensions, (ligne) => ligne.membreId);
  const versementsParMembre = indexer(versements, (ligne) => ligne.membreId);

  return membres.map((membre) => {
    const entree = entreeLedger({
      membre,
      suspensions: suspensionsParMembre.get(membre.id) ?? [],
      versements: versementsParMembre.get(membre.id) ?? [],
      tarifs,
      reglages,
    });
    const situation = etat({ ...entree, dateRef });
    return {
      id: membre.id,
      nom: membre.nom,
      prenom: membre.prenom,
      telephone: membre.telephone,
      statut: membre.statut,
      pastille: situation.pastille,
      montantDu: situation.montantDu,
      etat: situation,
    };
  });
}

/** Le versement virtuel « ouverture » n'a pas de ligne Versement : on ne le stocke pas. */
export function imputationsPersistantes(
  membreId: string,
  imputations: ImputationLedger[],
): ImputationEnregistree[] {
  return imputations
    .filter((ligne) => ligne.versementId !== "ouverture")
    .map((ligne) => ({
      versementId: ligne.versementId,
      membreId,
      echeance: ligne.type,
      annee: ligne.annee,
      mois: ligne.mois,
      montant: ligne.montant,
    }));
}
