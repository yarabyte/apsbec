import type { StatutMois } from "@/lib/ledger/types";
import { formatDate } from "@/lib/dates";
import { formatFCFA } from "@/lib/money";

import type { StatutListe } from "@/lib/membres/liste";

export function libelleStatutMembre(statut: StatutListe): string {
  switch (statut) {
    case "ACTIF":
      return "Actif";
    case "SUSPENDU":
      return "Suspendu";
    case "DEMISSIONNAIRE":
      return "Démissionnaire";
  }
}

export function libelleStatutMois(statut: StatutMois): string {
  switch (statut) {
    case "PAYE":
      return "Payé";
    case "PARTIEL":
      return "Partiel";
    case "DU":
      return "Dû";
    case "EN_RETARD":
      return "En retard";
    case "SUSPENDU":
      return "Suspendu";
    case "FUTUR":
      return "À venir";
    case "HORS_ADHESION":
      return "Hors adhésion";
  }
}

type Situation = {
  montantDu: number;
  retardMois: number;
  avanceMois: number;
  avancePartielle: number;
};

export function libelleSituation(situation: Situation): string {
  if (situation.retardMois > 0) {
    return situation.retardMois === 1
      ? "1 mois de retard"
      : `${situation.retardMois} mois de retard`;
  }

  if (situation.avanceMois > 0 || situation.avancePartielle > 0) {
    const partielle =
      situation.avancePartielle > 0
        ? formatFCFA(situation.avancePartielle)
        : null;
    if (situation.avanceMois === 0) {
      return `Avance de ${partielle}`;
    }
    const mois =
      situation.avanceMois === 1
        ? "1 mois d'avance"
        : `${situation.avanceMois} mois d'avance`;
    return partielle ? `${mois} et ${partielle}` : mois;
  }

  if (situation.montantDu > 0) return "À jour des mois";
  return "À jour";
}

export function valeurInscription(due: boolean, payee: boolean): string {
  if (!due) return "Non due";
  return payee ? "Payée" : "Non payée";
}

export function inscriptionDue(
  grille: { statut: StatutMois }[],
): boolean {
  return grille.some(
    (cellule) =>
      cellule.statut !== "HORS_ADHESION" && cellule.statut !== "SUSPENDU",
  );
}

export function libelleMode(mode: "ESPECES" | "MOBILE_MONEY"): string {
  return mode === "MOBILE_MONEY" ? "Mobile Money" : "Espèces";
}

export function libelleVersement(versement: {
  date: Date;
  montant: number;
  mode: "ESPECES" | "MOBILE_MONEY";
  reference: string | null;
}): string {
  const reference = versement.reference ? ` · ${versement.reference}` : "";
  return `${formatDate(versement.date)} · ${formatFCFA(versement.montant)} · ${libelleMode(versement.mode)}${reference}`;
}
