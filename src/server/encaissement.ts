import { Prisma, StatutMembre, VersementType, type ModePaiement } from "@prisma/client";

import { toIsoDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { formaterNumeroRecu } from "@/lib/encaissement/numero";
import {
  MESSAGE_INTROUVABLE,
  evaluerVersement,
} from "@/lib/exceptionnelles/calcul";
import { etat, imputer, simulerVersement, type VersementLedger } from "@/lib/ledger";
import { nomAffiche } from "@/lib/membres/liste";
import {
  ligneExceptionnelle,
  lienWhatsApp,
  texteAnnulation,
  texteRecu,
  texteRecuExceptionnel,
  texteRepartition,
} from "@/lib/whatsapp/recu";
import { verrouillerCotisation } from "@/server/exceptionnelles";
import { chargerEntreeLedger, recalculerMembre } from "@/server/ledger-service";

const STATUTS_ENCAISSABLES: StatutMembre[] = [
  StatutMembre.ACTIF,
  StatutMembre.SUSPENDU,
  StatutMembre.DEMISSIONNAIRE,
];

const APERCU_ID = "apercu";
const APERCU_CREE_LE = new Date("9999-12-31T00:00:00.000Z");

export type ActeurEncaissement = {
  id: string;
  nom: string;
  prenom: string;
};

export type SaisieVersement = {
  membreId: string;
  montant: number;
  mode: ModePaiement;
  reference: string | null;
  date: Date;
  jeton: string;
  exceptionnelleId?: string | null;
};

export type ResultatEnregistrement =
  | { ok: true; versementId: string; membreId: string }
  | { ok: false; message: string };

class EncaissementRefuse extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EncaissementRefuse";
  }
}

function messageLedger(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  if (
    error.message.startsWith("Membre") ||
    error.message.startsWith("Tarif") ||
    error.message.startsWith("Réglages")
  ) {
    return "La situation de ce membre ne peut pas être calculée.";
  }
  return null;
}

function cibleUnique(error: Prisma.PrismaClientKnownRequestError): string {
  const cible = error.meta?.target;
  if (Array.isArray(cible)) return cible.join(" ");
  return typeof cible === "string" ? cible : "";
}

async function attribuerNumeroRecu(
  tx: Prisma.TransactionClient,
  date: Date,
): Promise<string> {
  const annee = Number(toIsoDate(date).slice(0, 4));
  // L'upsert Prisma lit puis insère : deux premières écritures de l'année
  // se disputent la clé. ON CONFLICT crée la ligne sans annuler la transaction.
  await tx.$executeRaw`
    INSERT INTO "CompteurRecu" ("annee", "dernier")
    VALUES (${annee}, 0)
    ON CONFLICT ("annee") DO NOTHING
  `;
  const compteur = await tx.compteurRecu.update({
    where: { annee },
    data: { dernier: { increment: 1 } },
    select: { dernier: true },
  });
  return formaterNumeroRecu(annee, compteur.dernier);
}

function estConflitJeton(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    cibleUnique(error).includes("jetonIdempotence")
  );
}

async function versementDuJeton(jeton: string) {
  return prisma.versement.findUnique({
    where: { jetonIdempotence: jeton },
    select: { id: true, membreId: true },
  });
}

export async function calculerApercu(saisie: {
  membreId: string;
  montant: number;
  date: Date;
}): Promise<{ ok: true; texte: string } | { ok: false; message: string }> {
  try {
    const entree = await chargerEntreeLedger(saisie.membreId);
    const nouveau: VersementLedger = {
      id: APERCU_ID,
      date: saisie.date,
      createdAt: APERCU_CREE_LE,
      montant: saisie.montant,
    };
    const simulation = simulerVersement(entree, nouveau);
    const situation = etat({
      ...entree,
      versements: [...entree.versements, nouveau],
      dateRef: saisie.date,
    });

    return {
      ok: true,
      texte: texteRepartition({
        montant: saisie.montant,
        imputations: simulation.imputations,
        echeances: simulation.echeances,
        etatApres: situation,
        jourLimite: entree.reglages.jourLimite,
      }),
    };
  } catch (error) {
    const message = messageLedger(error);
    if (message) return { ok: false, message };
    throw error;
  }
}

export async function calculerApercuExceptionnel(saisie: {
  exceptionnelleId: string;
  membreId: string;
  montant: number;
}): Promise<{ ok: true; texte: string } | { ok: false; message: string }> {
  const cotisation = await prisma.cotisationExceptionnelle.findUnique({
    where: { id: saisie.exceptionnelleId },
    select: {
      id: true,
      titre: true,
      type: true,
      montant: true,
      cloturee: true,
    },
  });
  if (!cotisation) return { ok: false, message: MESSAGE_INTROUVABLE };

  const participation = await prisma.participationExceptionnelle.findUnique({
    where: {
      cotisationId_membreId: {
        cotisationId: cotisation.id,
        membreId: saisie.membreId,
      },
    },
    select: { membreId: true },
  });
  const somme = await prisma.versement.aggregate({
    where: {
      exceptionnelleId: cotisation.id,
      membreId: saisie.membreId,
      annule: false,
    },
    _sum: { montant: true },
  });
  const decision = evaluerVersement({
    cloturee: cotisation.cloturee,
    participant: participation !== null,
    type: cotisation.type,
    montant: cotisation.montant,
    dejaVerse: somme._sum.montant ?? 0,
    nouveau: saisie.montant,
  });
  if (!decision.ok) return decision;
  return {
    ok: true,
    texte: ligneExceptionnelle(
      cotisation.titre,
      decision.verse,
      decision.montantFixe,
    ),
  };
}

/**
 * Versement ciblé : il n'entre pas dans imputer() et ne recalcule pas
 * la fiche de cotisation du membre.
 */
async function enregistrerExceptionnel(
  tx: Prisma.TransactionClient,
  acteur: ActeurEncaissement,
  saisie: SaisieVersement & { exceptionnelleId: string; reference: string | null },
): Promise<{ ok: true; versementId: string; membreId: string }> {
  const membre = await tx.membre.findUnique({
    where: { id: saisie.membreId },
    select: { id: true, nom: true, prenom: true },
  });
  if (!membre) {
    throw new EncaissementRefuse("Ce membre ne peut pas être encaissé.");
  }

  const cotisation = await verrouillerCotisation(tx, saisie.exceptionnelleId);
  if (!cotisation) throw new EncaissementRefuse(MESSAGE_INTROUVABLE);

  const participation = await tx.participationExceptionnelle.findUnique({
    where: {
      cotisationId_membreId: {
        cotisationId: cotisation.id,
        membreId: membre.id,
      },
    },
    select: { membreId: true },
  });
  const somme = await tx.versement.aggregate({
    where: {
      exceptionnelleId: cotisation.id,
      membreId: membre.id,
      annule: false,
    },
    _sum: { montant: true },
  });
  const decision = evaluerVersement({
    cloturee: cotisation.cloturee,
    participant: participation !== null,
    type: cotisation.type,
    montant: cotisation.montant,
    dejaVerse: somme._sum.montant ?? 0,
    nouveau: saisie.montant,
  });
  if (!decision.ok) throw new EncaissementRefuse(decision.message);

  const numero = await attribuerNumeroRecu(tx, saisie.date);
  const reglages = await tx.reglages.findUnique({
    where: { id: 1 },
    select: { nomAssociation: true },
  });
  const texte = texteRecuExceptionnel({
    numero,
    membre,
    date: saisie.date,
    mode: saisie.mode,
    reference: saisie.reference,
    montant: saisie.montant,
    titre: cotisation.titre,
    verse: decision.verse,
    montantFixe: decision.montantFixe,
    tresorier: nomAffiche(acteur.nom, acteur.prenom),
    nomAssociation: reglages?.nomAssociation,
  });
  const cree = await tx.versement.create({
    data: {
      membreId: membre.id,
      type: VersementType.EXCEPTIONNELLE,
      exceptionnelleId: cotisation.id,
      montant: saisie.montant,
      mode: saisie.mode,
      reference: saisie.reference,
      date: saisie.date,
      numeroRecu: numero,
      texteRecu: texte,
      saisiParId: acteur.id,
      jetonIdempotence: saisie.jeton,
    },
    select: { id: true },
  });
  await tx.journalAudit.create({
    data: {
      acteurId: acteur.id,
      action: "VERSEMENT_ENREGISTRE",
      entite: "Versement",
      entiteId: cree.id,
      details: {
        numeroRecu: numero,
        montant: saisie.montant,
        membreId: membre.id,
        mode: saisie.mode,
        date: toIsoDate(saisie.date),
        type: VersementType.EXCEPTIONNELLE,
        exceptionnelleId: cotisation.id,
      },
    },
  });

  return { ok: true, versementId: cree.id, membreId: membre.id };
}

export async function enregistrerVersement(
  acteur: ActeurEncaissement,
  saisie: SaisieVersement,
): Promise<ResultatEnregistrement> {
  if (!saisie.jeton.trim()) {
    return { ok: false, message: "Jeton invalide." };
  }

  const deja = await versementDuJeton(saisie.jeton);
  if (deja) return { ok: true, versementId: deja.id, membreId: deja.membreId };

  try {
    return await prisma.$transaction(async (tx) => {
      const existant = await tx.versement.findUnique({
        where: { jetonIdempotence: saisie.jeton },
        select: { id: true, membreId: true },
      });
      if (existant) {
        return {
          ok: true as const,
          versementId: existant.id,
          membreId: existant.membreId,
        };
      }

      const referenceMobile =
        saisie.mode === "MOBILE_MONEY" ? (saisie.reference ?? "").trim() : null;
      if (referenceMobile !== null && referenceMobile.length === 0) {
        throw new EncaissementRefuse("Indiquez la référence Mobile Money.");
      }

      if (saisie.exceptionnelleId) {
        return enregistrerExceptionnel(tx, acteur, {
          ...saisie,
          exceptionnelleId: saisie.exceptionnelleId,
          reference: referenceMobile,
        });
      }

      const membre = await tx.membre.findUnique({
        where: { id: saisie.membreId },
        select: {
          id: true,
          nom: true,
          prenom: true,
          cotisant: true,
          statut: true,
          moisAdhesion: true,
        },
      });
      if (
        !membre ||
        !membre.cotisant ||
        !membre.moisAdhesion ||
        !STATUTS_ENCAISSABLES.includes(membre.statut)
      ) {
        throw new EncaissementRefuse("Ce membre ne peut pas être encaissé.");
      }

      const numero = await attribuerNumeroRecu(tx, saisie.date);

      const cree = await tx.versement.create({
        data: {
          membreId: membre.id,
          type: VersementType.COTISATION,
          montant: saisie.montant,
          mode: saisie.mode,
          reference: referenceMobile,
          date: saisie.date,
          numeroRecu: numero,
          texteRecu: "…",
          saisiParId: acteur.id,
          jetonIdempotence: saisie.jeton,
        },
        select: { id: true },
      });

      await recalculerMembre(membre.id, tx);
      const entree = await chargerEntreeLedger(membre.id, tx);
      const complet = imputer(entree);
      const situation = etat({ ...entree, dateRef: saisie.date });
      const reglages = await tx.reglages.findUnique({
        where: { id: 1 },
        select: { nomAssociation: true },
      });
      const texte = texteRecu({
        numero,
        membre,
        date: saisie.date,
        mode: saisie.mode,
        reference: referenceMobile,
        montant: saisie.montant,
        imputations: complet.imputations.filter(
          (ligne) => ligne.versementId === cree.id,
        ),
        echeances: complet.echeances,
        etatApres: situation,
        tresorier: nomAffiche(acteur.nom, acteur.prenom),
        jourLimite: entree.reglages.jourLimite,
        nomAssociation: reglages?.nomAssociation,
      });

      await tx.versement.update({
        where: { id: cree.id },
        data: { texteRecu: texte },
      });
      await tx.journalAudit.create({
        data: {
          acteurId: acteur.id,
          action: "VERSEMENT_ENREGISTRE",
          entite: "Versement",
          entiteId: cree.id,
          details: {
            numeroRecu: numero,
            montant: saisie.montant,
            membreId: membre.id,
            mode: saisie.mode,
            date: toIsoDate(saisie.date),
          },
        },
      });

      return { ok: true as const, versementId: cree.id, membreId: membre.id };
    });
  } catch (error) {
    if (estConflitJeton(error)) {
      const existant = await versementDuJeton(saisie.jeton);
      if (existant) {
        return {
          ok: true,
          versementId: existant.id,
          membreId: existant.membreId,
        };
      }
    }
    if (error instanceof EncaissementRefuse) {
      return { ok: false, message: error.message };
    }
    const message = messageLedger(error);
    if (message) return { ok: false, message };
    throw error;
  }
}

export async function annulerVersement(
  acteurId: string,
  versementId: string,
  motif: string,
): Promise<
  | { ok: true; texte: string; lien: string | null; membreId: string }
  | { ok: false; message: string }
> {
  const motifPropre = motif.trim();
  if (motifPropre.length < 10) {
    return {
      ok: false,
      message: "Le motif doit contenir au moins 10 caractères.",
    };
  }

  try {
    const resultat = await prisma.$transaction(async (tx) => {
      const versement = await tx.versement.findUnique({
        where: { id: versementId },
        select: {
          id: true,
          type: true,
          numeroRecu: true,
          montant: true,
          date: true,
          annule: true,
          membreId: true,
          membre: {
            select: { nom: true, prenom: true, telephone: true },
          },
        },
      });
      if (!versement) {
        throw new EncaissementRefuse("Ce versement est introuvable.");
      }
      if (versement.annule) {
        throw new EncaissementRefuse("Ce versement est déjà annulé.");
      }

      const maj = await tx.versement.updateMany({
        where: { id: versementId, annule: false },
        data: {
          annule: true,
          motifAnnulation: motifPropre,
          annuleLe: new Date(),
          annuleParId: acteurId,
        },
      });
      if (maj.count !== 1) {
        throw new EncaissementRefuse("Ce versement est déjà annulé.");
      }

      if (versement.type === VersementType.COTISATION) {
        await recalculerMembre(versement.membreId, tx);
      }
      const reglages = await tx.reglages.findUnique({
        where: { id: 1 },
        select: { nomAssociation: true },
      });
      await tx.journalAudit.create({
        data: {
          acteurId,
          action: "VERSEMENT_ANNULE",
          entite: "Versement",
          entiteId: versement.id,
          details: {
            numeroRecu: versement.numeroRecu,
            montant: versement.montant,
            membreId: versement.membreId,
            motif: motifPropre,
          },
        },
      });

      const texte = texteAnnulation(
        {
          numero: versement.numeroRecu,
          membre: versement.membre,
          date: versement.date,
          montant: versement.montant,
          nomAssociation: reglages?.nomAssociation,
        },
        motifPropre,
      );
      let lien: string | null = null;
      try {
        lien = lienWhatsApp(versement.membre.telephone, texte);
      } catch {
        lien = null;
      }

      return { texte, lien, membreId: versement.membreId };
    });

    return { ok: true, ...resultat };
  } catch (error) {
    if (error instanceof EncaissementRefuse) {
      return { ok: false, message: error.message };
    }
    const message = messageLedger(error);
    if (message) return { ok: false, message };
    throw error;
  }
}
