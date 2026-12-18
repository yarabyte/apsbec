import {
  addMonths,
  firstOfMonth,
  monthKey,
  toIsoDate,
} from "@/lib/dates";
import type { StatutListe } from "@/lib/membres/liste";
import { nomAffiche } from "@/lib/membres/liste";
import { moisLibelle } from "@/lib/membres/mois";
import { formatFCFA } from "@/lib/money";
import { formatPhone } from "@/lib/phone";

export type PlageSuspension = {
  moisDebut: Date;
  moisFin: Date | null;
};

export type SuspensionSuivie = PlageSuspension & { id: string };

export type FermetureSuspension = {
  id: string;
  moisFin: Date;
};

export type PlanReprise =
  | { possible: false; texte: string }
  | {
      possible: true;
      texte: string;
      fermetures: FermetureSuspension[];
      retraits: string[];
    };

export type ContexteFiche = {
  id: string;
  nomAffiche: string;
  nom: string;
  prenom: string;
  telephone: string;
  naissance: { jour: string; mois: string; annee: string };
  anneeNaissanceMax: number;
  aujourdhui: string;
  moisDefaut: { mois: string; annee: string };
  annees: string[];
  soldeSens: "dette" | "avance";
  soldeMontant: string;
  soldeLibelle: string;
  verrouille: boolean;
  estAdmin: boolean;
  peutChangerStatut: boolean;
  reprisePossible: boolean;
  texteReprise: string;
};

function cleFin(fin: Date | null): string {
  return fin ? monthKey(firstOfMonth(fin)) : "9999-12";
}

export function plagesSeChevauchent(
  a: PlageSuspension,
  b: PlageSuspension,
): boolean {
  const debutA = monthKey(firstOfMonth(a.moisDebut));
  const debutB = monthKey(firstOfMonth(b.moisDebut));
  return debutA <= cleFin(b.moisFin) && debutB <= cleFin(a.moisFin);
}

export function chevaucheUneSuspension(
  existantes: PlageSuspension[],
  nouvelle: PlageSuspension,
): boolean {
  return existantes.some((plage) => plagesSeChevauchent(plage, nouvelle));
}

/**
 * Dernier mois couvert quand on réactive : le mois précédent.
 * Null si la suspension n'a pas commencé avant le mois courant
 * (la refermer au mois précédent la viderait).
 */
export function clotureReactivation(
  moisDebut: Date,
  moisCourant: Date,
): Date | null {
  const fin = addMonths(firstOfMonth(moisCourant), -1);
  if (monthKey(fin) < monthKey(firstOfMonth(moisDebut))) return null;
  return fin;
}

function libelleMois(date: Date): string {
  const cle = monthKey(firstOfMonth(date));
  const mois = moisLibelle(Number(cle.slice(5, 7))).toLocaleLowerCase("fr-FR");
  return `${mois} ${cle.slice(0, 4)}`;
}

export function planReprise(
  statut: StatutListe,
  suspensions: SuspensionSuivie[],
  aujourdhui: Date,
): PlanReprise {
  if (statut === "DEMISSIONNAIRE") {
    return {
      possible: false,
      texte: "Un démissionnaire ne peut pas être réactivé.",
    };
  }

  const ouvertes = suspensions.filter((suspension) => suspension.moisFin === null);
  if (ouvertes.length === 0) {
    if (statut !== "SUSPENDU") {
      return {
        possible: false,
        texte: "Ce membre n'a pas de suspension en cours.",
      };
    }
    return {
      possible: true,
      texte: "Les suspensions ont déjà une date de fin. Le membre redevient actif.",
      fermetures: [],
      retraits: [],
    };
  }

  const fermetures: FermetureSuspension[] = [];
  const retraits: string[] = [];
  for (const ouverte of ouvertes) {
    const fin = clotureReactivation(ouverte.moisDebut, aujourdhui);
    if (!fin) retraits.push(ouverte.id);
    else fermetures.push({ id: ouverte.id, moisFin: fin });
  }

  let texte: string;
  if (ouvertes.length === 1 && fermetures.length === 1 && fermetures[0]) {
    texte = `La suspension en cours sera fermée en ${libelleMois(fermetures[0].moisFin)}. Le membre redevient actif.`;
  } else if (ouvertes.length === 1 && retraits.length === 1) {
    texte =
      "La suspension en cours commence ce mois-ci ou plus tard. Elle sera retirée et le membre redevient actif.";
  } else {
    texte =
      "Les suspensions en cours seront fermées au mois précédent, ou retirées si elles commencent ce mois-ci ou plus tard. Le membre redevient actif.";
  }

  return { possible: true, texte, fermetures, retraits };
}

/** Une suspension ne peut pas commencer avant l'adhésion : le défaut avance alors jusqu'à ce mois. */
export function moisParDefaut(
  moisAdhesion: Date,
  aujourdhui: Date,
): { mois: string; annee: string } {
  const adhesion = monthKey(firstOfMonth(moisAdhesion));
  const courant = monthKey(firstOfMonth(aujourdhui));
  const cle = courant >= adhesion ? courant : adhesion;
  return {
    annee: cle.slice(0, 4),
    mois: String(Number(cle.slice(5, 7))),
  };
}

export function anneesPeriode(anneeAdhesion: number, anneeCourante: number): string[] {
  const fin = Math.max(anneeAdhesion, anneeCourante) + 2;
  const annees: string[] = [];
  for (let annee = anneeAdhesion; annee <= fin; annee += 1) {
    annees.push(String(annee));
  }
  return annees;
}

export function libelleSoldeOuverture(montant: number): string {
  if (montant > 0) return `${formatFCFA(montant)} de dette`;
  if (montant < 0) return `${formatFCFA(-montant)} d'avance`;
  return "Aucun";
}

export function saisieSolde(montant: number): {
  sens: "dette" | "avance";
  montant: string;
} {
  if (montant < 0) return { sens: "avance", montant: String(-montant) };
  if (montant > 0) return { sens: "dette", montant: String(montant) };
  return { sens: "dette", montant: "" };
}

export function texteDetteRestante(montantDu: number, situation: string): string {
  if (montantDu <= 0) return "Aucune dette ne restera due.";
  return `Dette qui restera due : ${formatFCFA(montantDu)} · ${situation}.`;
}

export function partiesDateCivile(date: Date): {
  jour: string;
  mois: string;
  annee: string;
} {
  return {
    jour: String(date.getUTCDate()),
    mois: String(date.getUTCMonth() + 1),
    annee: String(date.getUTCFullYear()),
  };
}

export function construireContexteFiche(params: {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  dateNaissance: Date;
  statut: StatutListe;
  moisAdhesion: Date;
  soldeOuverture: number;
  nombreVersements: number;
  suspensions: SuspensionSuivie[];
  estAdmin: boolean;
  aujourdhui: Date;
}): ContexteFiche {
  const reprise = planReprise(
    params.statut,
    params.suspensions,
    params.aujourdhui,
  );
  const solde = saisieSolde(params.soldeOuverture);
  const anneeCourante = Number(monthKey(params.aujourdhui).slice(0, 4));
  const anneeAdhesion = Number(monthKey(params.moisAdhesion).slice(0, 4));

  return {
    id: params.id,
    nomAffiche: nomAffiche(params.nom, params.prenom),
    nom: params.nom,
    prenom: params.prenom,
    telephone: formatPhone(params.telephone),
    naissance: partiesDateCivile(params.dateNaissance),
    anneeNaissanceMax: anneeCourante,
    aujourdhui: toIsoDate(params.aujourdhui),
    moisDefaut: moisParDefaut(params.moisAdhesion, params.aujourdhui),
    annees: anneesPeriode(anneeAdhesion, anneeCourante),
    soldeSens: solde.sens,
    soldeMontant: solde.montant,
    soldeLibelle: libelleSoldeOuverture(params.soldeOuverture),
    verrouille: params.nombreVersements > 0,
    estAdmin: params.estAdmin,
    peutChangerStatut: params.statut !== "DEMISSIONNAIRE",
    reprisePossible: reprise.possible,
    texteReprise: reprise.texte,
  };
}
