export type TypeTarif = "INSCRIPTION" | "MENSUALITE";

export type TypeEcheance = "OUVERTURE" | "INSCRIPTION" | "MENSUALITE";

export type Pastille = "A_JOUR" | "ALERTE" | "RETARD";

export type StatutMois =
  | "PAYE"
  | "PARTIEL"
  | "DU"
  | "EN_RETARD"
  | "SUSPENDU"
  | "FUTUR"
  | "HORS_ADHESION";

export type MembreLedger = {
  dateDemande: Date;
  moisAdhesion: Date;
  moisDemission: Date | null;
  soldeOuverture: number;
  estNouveau: boolean;
};

/** moisFin null = suspension sans fin. */
export type SuspensionLedger = {
  moisDebut: Date;
  moisFin: Date | null;
};

/** Cotisations non annulées uniquement. */
export type VersementLedger = {
  id: string;
  date: Date;
  createdAt: Date;
  montant: number;
};

export type TarifLedger = {
  type: TypeTarif;
  montant: number;
  dateEffet: Date;
};

export type ReglagesLedger = {
  jourLimite: number;
  seuilRetardMois: number;
};

export type EntreeLedger = {
  membre: MembreLedger;
  suspensions: SuspensionLedger[];
  versements: VersementLedger[];
  tarifs: TarifLedger[];
  reglages: ReglagesLedger;
};

export type EcheanceLedger = {
  cle: string;
  type: TypeEcheance;
  annee: number | null;
  mois: number | null;
  montant: number;
  dateEchue: Date;
};

export type EcheanceAvecReste = EcheanceLedger & {
  paye: number;
  reste: number;
};

export type ImputationLedger = {
  versementId: string;
  cleEcheance: string;
  type: TypeEcheance;
  annee: number | null;
  mois: number | null;
  montant: number;
};

export type ResultatImputation = {
  imputations: ImputationLedger[];
  echeances: EcheanceAvecReste[];
  nonImpute: number;
};

export type CelluleGrille = {
  annee: number;
  mois: number;
  statut: StatutMois;
  montantPaye: number;
  montant: number;
  reste: number;
};

export type EtatLedger = {
  montantDu: number;
  retardMois: number;
  avanceMois: number;
  avancePartielle: number;
  inscriptionAnneePayee: boolean;
  pastille: Pastille;
  grille: CelluleGrille[];
};

export type ResultatSimulation = {
  imputations: ImputationLedger[];
  echeances: EcheanceAvecReste[];
  nonImpute: number;
};
