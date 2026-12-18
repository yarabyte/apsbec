import { DepenseStatut } from "@prisma/client";

import {
  estDansMois,
  moisDemande,
  optionsMois,
  repartitionParCategorie,
  soldeCaisse,
  totalDepensesComptabilisees,
  totalDuMois,
  totalEnAttente,
  totalVersementsComptabilises,
  type LigneDepense,
  type LigneVersement,
} from "@/lib/caisse/calcul";
import { monthKey, moisLabel } from "@/lib/dates";
import { prisma } from "@/lib/db";

export type DepenseVue = LigneDepense & {
  id: string;
  motif: string;
  motifRejet: string | null;
  aPhoto: boolean;
  createdAt: Date;
};

export type VueCaisse = {
  soldeInitial: number;
  totalVersements: number;
  totalDepensesValidees: number;
  solde: number;
  enAttente: number;
  mois: string;
  libelleMois: string;
  optionsMois: { valeur: string; libelle: string }[];
  entreesMois: number;
  sortiesMois: number;
  repartition: ReturnType<typeof repartitionParCategorie>;
  depenses: DepenseVue[];
};

function versStatut(statut: DepenseStatut): LigneDepense["statut"] {
  if (statut === DepenseStatut.VALIDEE) return "VALIDEE";
  if (statut === DepenseStatut.REJETEE) return "REJETEE";
  return "A_VALIDER";
}

export async function chargerCaisse(
  moisDemandeBrut: string | undefined,
  aujourdhui: Date,
): Promise<VueCaisse> {
  const mois = moisDemande(moisDemandeBrut, aujourdhui);
  const [reglages, versementsDb, depensesDb] = await Promise.all([
    prisma.reglages.findUnique({
      where: { id: 1 },
      select: { soldeInitialCaisse: true },
    }),
    prisma.versement.findMany({
      select: { montant: true, annule: true, date: true },
    }),
    prisma.depense.findMany({
      select: {
        id: true,
        montant: true,
        statut: true,
        date: true,
        motif: true,
        motifRejet: true,
        justificatif: true,
        createdAt: true,
        categorieId: true,
        categorie: { select: { nom: true } },
      },
    }),
  ]);

  const versements: LigneVersement[] = versementsDb.map((ligne) => ({
    montant: ligne.montant,
    annule: ligne.annule,
    date: ligne.date,
  }));
  const depenses: DepenseVue[] = depensesDb.map((ligne) => ({
    id: ligne.id,
    montant: ligne.montant,
    statut: versStatut(ligne.statut),
    date: ligne.date,
    categorieId: ligne.categorieId,
    categorieNom: ligne.categorie.nom,
    motif: ligne.motif,
    motifRejet: ligne.motifRejet,
    aPhoto: ligne.justificatif !== null,
    createdAt: ligne.createdAt,
  }));

  const soldeInitial = reglages?.soldeInitialCaisse ?? 0;
  const totalVersements = totalVersementsComptabilises(versements);
  const totalDepensesValidees = totalDepensesComptabilisees(depenses);
  const duMois = depenses.filter((ligne) => estDansMois(ligne.date, mois));
  duMois.sort(
    (a, b) =>
      b.date.getTime() - a.date.getTime() ||
      b.createdAt.getTime() - a.createdAt.getTime(),
  );

  const dates = [
    ...versements.map((ligne) => ligne.date),
    ...depenses.map((ligne) => ligne.date),
  ];
  const premiere = dates.reduce<Date | null>((plusAncienne, date) => {
    if (!plusAncienne || date.getTime() < plusAncienne.getTime()) return date;
    return plusAncienne;
  }, null);

  const valideesDuMois = duMois.filter((ligne) => ligne.statut === "VALIDEE");

  return {
    soldeInitial,
    totalVersements,
    totalDepensesValidees,
    solde: soldeCaisse({
      soldeInitial,
      totalVersements,
      totalDepensesValidees,
    }),
    enAttente: totalEnAttente(depenses),
    mois: monthKey(mois),
    libelleMois: moisLabel(mois),
    optionsMois: optionsMois(aujourdhui, premiere),
    entreesMois: totalDuMois(
      versements.filter((ligne) => !ligne.annule),
      mois,
    ),
    sortiesMois: totalDuMois(valideesDuMois, mois),
    repartition: repartitionParCategorie(duMois),
    depenses: duMois,
  };
}

export async function resumeAccueil(
  aujourdhui: Date,
): Promise<{ solde: number; encaisseMois: number }> {
  const vue = await chargerCaisse(undefined, aujourdhui);
  return { solde: vue.solde, encaisseMois: vue.entreesMois };
}
