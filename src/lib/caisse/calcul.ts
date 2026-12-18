import {
  addMonths,
  firstOfMonth,
  moisLabel,
  monthKey,
  parseIsoDate,
} from "@/lib/dates";

export type StatutDepense = "A_VALIDER" | "VALIDEE" | "REJETEE";

export type LigneVersement = {
  montant: number;
  annule: boolean;
  date: Date;
};

export type LigneDepense = {
  montant: number;
  statut: StatutDepense;
  date: Date;
  categorieId: string;
  categorieNom: string;
};

export type PartCategorie = {
  categorieId: string;
  nom: string;
  montant: number;
};

const MONTANT_INVALIDE = "Le montant doit être un entier de FCFA.";

function exigerMontant(valeur: number, negatifInterdit: boolean): void {
  if (!Number.isInteger(valeur) || (negatifInterdit && valeur < 0)) {
    throw new Error(MONTANT_INVALIDE);
  }
}

export function soldeCaisse(entree: {
  soldeInitial: number;
  totalVersements: number;
  totalDepensesValidees: number;
}): number {
  exigerMontant(entree.soldeInitial, false);
  exigerMontant(entree.totalVersements, true);
  exigerMontant(entree.totalDepensesValidees, true);
  return (
    entree.soldeInitial + entree.totalVersements - entree.totalDepensesValidees
  );
}

/** Versements annulés exclus. Cotisations et exceptionnelles sont déjà dans la liste. */
export function totalVersementsComptabilises(lignes: LigneVersement[]): number {
  let total = 0;
  for (const ligne of lignes) {
    exigerMontant(ligne.montant, true);
    if (!ligne.annule) total += ligne.montant;
  }
  return total;
}

/** Seules les dépenses validées sortent de la caisse. */
export function totalDepensesComptabilisees(lignes: LigneDepense[]): number {
  let total = 0;
  for (const ligne of lignes) {
    exigerMontant(ligne.montant, true);
    if (ligne.statut === "VALIDEE") total += ligne.montant;
  }
  return total;
}

export function totalEnAttente(lignes: LigneDepense[]): number {
  let total = 0;
  for (const ligne of lignes) {
    exigerMontant(ligne.montant, true);
    if (ligne.statut === "A_VALIDER") total += ligne.montant;
  }
  return total;
}

export function estDansMois(date: Date, mois: Date): boolean {
  return monthKey(date) === monthKey(firstOfMonth(mois));
}

export function totalDuMois(
  lignes: { montant: number; date: Date }[],
  mois: Date,
): number {
  let total = 0;
  for (const ligne of lignes) {
    exigerMontant(ligne.montant, true);
    if (estDansMois(ligne.date, mois)) total += ligne.montant;
  }
  return total;
}

export function repartitionParCategorie(lignes: LigneDepense[]): PartCategorie[] {
  const groupes = new Map<string, PartCategorie>();
  for (const ligne of lignes) {
    if (ligne.statut !== "VALIDEE") continue;
    exigerMontant(ligne.montant, true);
    const courant = groupes.get(ligne.categorieId);
    if (courant) {
      courant.montant += ligne.montant;
    } else {
      groupes.set(ligne.categorieId, {
        categorieId: ligne.categorieId,
        nom: ligne.categorieNom,
        montant: ligne.montant,
      });
    }
  }

  return [...groupes.values()].sort(
    (a, b) => b.montant - a.montant || a.nom.localeCompare(b.nom, "fr"),
  );
}

export function moisDemande(valeur: string | undefined, aujourdhui: Date): Date {
  const courant = firstOfMonth(aujourdhui);
  if (!valeur || !/^\d{4}-\d{2}$/.test(valeur)) return courant;
  const date = parseIsoDate(`${valeur}-01`);
  if (!date || date.getTime() > courant.getTime()) return courant;
  return date;
}

export function optionsMois(
  aujourdhui: Date,
  premiere: Date | null,
): { valeur: string; libelle: string }[] {
  const fin = firstOfMonth(aujourdhui);
  let debut = addMonths(fin, -23);
  if (premiere) {
    const ancien = firstOfMonth(premiere);
    if (ancien.getTime() < debut.getTime() && ancien.getTime() <= fin.getTime()) {
      debut = ancien;
    }
  }

  const options: { valeur: string; libelle: string }[] = [];
  for (
    let curseur = fin;
    curseur.getTime() >= debut.getTime();
    curseur = addMonths(curseur, -1)
  ) {
    options.push({ valeur: monthKey(curseur), libelle: moisLabel(curseur) });
    if (options.length > 360) break;
  }
  return options;
}
