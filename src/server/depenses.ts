import { DepenseStatut } from "@prisma/client";

import { nomAffiche } from "@/lib/membres/liste";
import { prisma } from "@/lib/db";
import { JustificatifInvalide, preparerJustificatif } from "@/server/justificatif";
import {
  StockageIndisponible,
  cheminRelatifJustificatif,
  creerIdentifiant,
  ecrireJustificatif,
  supprimerJustificatif,
} from "@/server/stockage-justificatif";

const DEJA_TRAITEE = "Cette dépense est introuvable ou déjà traitée.";
const PAS_AUTEUR =
  "Vous ne pouvez pas décider d'une dépense que vous avez saisie.";

export type ResultatEnregistrement =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type ResultatDecision =
  | { ok: true }
  | { ok: false; message: string };

export type DepenseAValider = {
  id: string;
  montant: number;
  categorie: string;
  motif: string;
  date: Date;
  auteur: string;
  aMoi: boolean;
  aPhoto: boolean;
};

export async function enregistrerDepense(entree: {
  acteurId: string;
  montant: number;
  categorieId: string;
  motif: string;
  date: Date;
  image: Buffer;
}): Promise<ResultatEnregistrement> {
  const categorie = await prisma.categorieDepense.findFirst({
    where: { id: entree.categorieId, actif: true },
    select: { id: true },
  });
  if (!categorie) {
    return { ok: false, message: "Choisissez une catégorie." };
  }

  let jpeg: Buffer;
  try {
    jpeg = await preparerJustificatif(entree.image);
  } catch (error) {
    if (error instanceof JustificatifInvalide || error instanceof StockageIndisponible) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  const id = creerIdentifiant();
  const relatif = cheminRelatifJustificatif(entree.date.getUTCFullYear(), id);

  try {
    await ecrireJustificatif(relatif, jpeg);
  } catch (error) {
    if (error instanceof StockageIndisponible) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  try {
    await prisma.$transaction(async (tx) => {
      const encore = await tx.categorieDepense.findFirst({
        where: { id: entree.categorieId, actif: true },
        select: { id: true },
      });
      if (!encore) {
        throw new JustificatifInvalide("Choisissez une catégorie.");
      }

      await tx.depense.create({
        data: {
          id,
          montant: entree.montant,
          categorieId: entree.categorieId,
          motif: entree.motif,
          date: entree.date,
          justificatif: relatif,
          statut: DepenseStatut.A_VALIDER,
          saisieParId: entree.acteurId,
        },
      });
    });
  } catch (error) {
    await supprimerJustificatif(relatif);
    if (error instanceof JustificatifInvalide) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  return { ok: true, id };
}

export async function deciderDepense(entree: {
  acteurId: string;
  depenseId: string;
  decision: "VALIDEE" | "REJETEE";
  motifRejet?: string;
}): Promise<ResultatDecision> {
  if (entree.decision === "REJETEE" && !entree.motifRejet?.trim()) {
    return { ok: false, message: "Indiquez le motif du rejet." };
  }

  let resultat: ResultatDecision = { ok: false, message: DEJA_TRAITEE };

  await prisma.$transaction(async (tx) => {
    const depense = await tx.depense.findUnique({
      where: { id: entree.depenseId },
      select: {
        id: true,
        statut: true,
        saisieParId: true,
        montant: true,
        categorieId: true,
      },
    });
    if (!depense || depense.statut !== DepenseStatut.A_VALIDER) {
      resultat = { ok: false, message: DEJA_TRAITEE };
      return;
    }
    if (depense.saisieParId === entree.acteurId) {
      resultat = { ok: false, message: PAS_AUTEUR };
      return;
    }

    const data =
      entree.decision === "VALIDEE"
        ? {
            statut: DepenseStatut.VALIDEE,
            valideeParId: entree.acteurId,
            valideeLe: new Date(),
            motifRejet: null,
          }
        : {
            statut: DepenseStatut.REJETEE,
            valideeParId: entree.acteurId,
            valideeLe: new Date(),
            motifRejet: entree.motifRejet?.trim(),
          };

    const maj = await tx.depense.updateMany({
      where: {
        id: depense.id,
        statut: DepenseStatut.A_VALIDER,
        saisieParId: { not: entree.acteurId },
      },
      data,
    });
    if (maj.count !== 1) {
      resultat = { ok: false, message: DEJA_TRAITEE };
      return;
    }

    await tx.journalAudit.create({
      data: {
        acteurId: entree.acteurId,
        action:
          entree.decision === "VALIDEE" ? "DEPENSE_VALIDEE" : "DEPENSE_REJETEE",
        entite: "Depense",
        entiteId: depense.id,
        details:
          entree.decision === "VALIDEE"
            ? { montant: depense.montant, categorieId: depense.categorieId }
            : { montant: depense.montant, motif: entree.motifRejet?.trim() },
      },
    });
    resultat = { ok: true };
  });

  return resultat;
}

export async function chargerDepensesAValider(
  acteurId: string,
): Promise<DepenseAValider[]> {
  const lignes = await prisma.depense.findMany({
    where: { statut: DepenseStatut.A_VALIDER },
    select: {
      id: true,
      montant: true,
      motif: true,
      date: true,
      justificatif: true,
      saisieParId: true,
      createdAt: true,
      categorie: { select: { nom: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const auteurs = await prisma.membre.findMany({
    where: { id: { in: [...new Set(lignes.map((ligne) => ligne.saisieParId))] } },
    select: { id: true, nom: true, prenom: true },
  });
  const parId = new Map(auteurs.map((auteur) => [auteur.id, auteur]));

  return lignes.map((ligne) => {
    const auteur = parId.get(ligne.saisieParId);
    return {
      id: ligne.id,
      montant: ligne.montant,
      categorie: ligne.categorie.nom,
      motif: ligne.motif,
      date: ligne.date,
      auteur: auteur
        ? nomAffiche(auteur.nom, auteur.prenom)
        : "Compte inconnu",
      aMoi: ligne.saisieParId === acteurId,
      aPhoto: ligne.justificatif !== null,
    };
  });
}
