import {
  Prisma,
  Role,
  StatutMembre,
  VersementType,
  type PrismaClient,
} from "@prisma/client";

import { monthKey, toIsoDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { etat } from "@/lib/ledger";
import { genererPinProvisoire, hacherPin } from "@/lib/auth/pin";
import type { StatutListe } from "@/lib/membres/liste";
import { libelleSituation } from "@/lib/membres/textes";
import {
  chevaucheUneSuspension,
  planReprise,
  texteDetteRestante,
  type PlageSuspension,
} from "@/lib/membres/statuts";
import { MOTIF_DEVERROUILLAGE_MIN } from "@/lib/membres/statuts-schema";
import { lienWhatsApp } from "@/lib/whatsapp/recu";
import { textePinProvisoire } from "@/lib/whatsapp/pin";
import { chargerEntreeLedger, recalculerMembre } from "@/server/ledger-service";

type Client = Prisma.TransactionClient | PrismaClient;

export class ErreurMetier extends Error {
  champs?: Record<string, string>;

  constructor(message: string, champs?: Record<string, string>) {
    super(message);
    this.name = "ErreurMetier";
    this.champs = champs;
  }
}

function estStatutFiche(statut: StatutMembre): statut is StatutListe {
  return (
    statut === StatutMembre.ACTIF ||
    statut === StatutMembre.SUSPENDU ||
    statut === StatutMembre.DEMISSIONNAIRE
  );
}

function traduireCalcul(error: unknown): never {
  if (error instanceof ErreurMetier) throw error;
  if (
    error instanceof Error &&
    (error.message.startsWith("Membre") ||
      error.message.startsWith("Aucun tarif") ||
      error.message.startsWith("Tarif") ||
      error.message.startsWith("Réglages"))
  ) {
    throw new ErreurMetier("La situation de ce membre ne peut pas être calculée.");
  }
  throw error;
}

async function ecrire<T>(
  travail: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  try {
    return await prisma.$transaction(travail);
  } catch (error) {
    traduireCalcul(error);
  }
}

async function lireMembre(client: Client, membreId: string) {
  const membre = await client.membre.findUnique({
    where: { id: membreId },
    include: {
      suspensions: {
        select: { id: true, moisDebut: true, moisFin: true },
      },
    },
  });
  if (!membre || !membre.moisAdhesion || !estStatutFiche(membre.statut)) {
    throw new ErreurMetier("Ce membre est introuvable.");
  }
  return { ...membre, moisAdhesion: membre.moisAdhesion, statut: membre.statut };
}

async function auditer(
  tx: Prisma.TransactionClient,
  acteurId: string,
  action: string,
  membreId: string,
  details: Prisma.InputJsonObject,
) {
  await tx.journalAudit.create({
    data: {
      acteurId,
      action,
      entite: "Membre",
      entiteId: membreId,
      details,
    },
  });
}

function refuserDemissionnaire(statut: StatutListe, moisDemission: Date | null) {
  if (statut === StatutMembre.DEMISSIONNAIRE || moisDemission) {
    throw new ErreurMetier("Un démissionnaire ne peut pas être suspendu.");
  }
}

export async function suspendreMembre(
  acteurId: string,
  saisie: {
    membreId: string;
    moisDebut: Date;
    moisFin: Date | null;
    motif: string;
  },
): Promise<void> {
  await ecrire(async (tx) => {
    const membre = await lireMembre(tx, saisie.membreId);
    refuserDemissionnaire(membre.statut, membre.moisDemission);
    if (monthKey(saisie.moisDebut) < monthKey(membre.moisAdhesion)) {
      throw new ErreurMetier("Le mois de début est avant le mois d'adhésion.");
    }
    if (saisie.moisFin && monthKey(saisie.moisFin) < monthKey(saisie.moisDebut)) {
      throw new ErreurMetier("Le mois de fin est avant le mois de début.");
    }

    const nouvelle: PlageSuspension = {
      moisDebut: saisie.moisDebut,
      moisFin: saisie.moisFin,
    };
    if (chevaucheUneSuspension(membre.suspensions, nouvelle)) {
      throw new ErreurMetier(
        "Cette période chevauche une suspension déjà enregistrée.",
      );
    }

    const creee = await tx.suspension.create({
      data: {
        membreId: saisie.membreId,
        moisDebut: saisie.moisDebut,
        moisFin: saisie.moisFin,
        motif: saisie.motif.trim(),
        createdById: acteurId,
      },
    });
    await tx.membre.update({
      where: { id: saisie.membreId },
      data: { statut: StatutMembre.SUSPENDU },
    });
    await recalculerMembre(saisie.membreId, tx);
    await auditer(tx, acteurId, "SUSPENSION_CREEE", saisie.membreId, {
      suspensionId: creee.id,
      moisDebut: monthKey(saisie.moisDebut),
      moisFin: saisie.moisFin ? monthKey(saisie.moisFin) : null,
      motif: saisie.motif.trim(),
    });
  });
}

export async function reactiverMembre(
  acteurId: string,
  membreId: string,
  aujourdhui: Date,
): Promise<void> {
  await ecrire(async (tx) => {
    const membre = await lireMembre(tx, membreId);
    if (membre.statut === StatutMembre.DEMISSIONNAIRE || membre.moisDemission) {
      throw new ErreurMetier("Un démissionnaire ne peut pas être réactivé.");
    }
    const plan = planReprise(membre.statut, membre.suspensions, aujourdhui);
    if (!plan.possible) throw new ErreurMetier(plan.texte);

    for (const id of plan.retraits) {
      await tx.suspension.delete({ where: { id } });
    }
    for (const fermeture of plan.fermetures) {
      await tx.suspension.update({
        where: { id: fermeture.id },
        data: { moisFin: fermeture.moisFin },
      });
    }
    await tx.membre.update({
      where: { id: membreId },
      data: { statut: StatutMembre.ACTIF },
    });
    await recalculerMembre(membreId, tx);
    await auditer(tx, acteurId, "MEMBRE_REACTIVE", membreId, {
      fermetures: plan.fermetures.map((fermeture) => ({
        id: fermeture.id,
        moisFin: monthKey(fermeture.moisFin),
      })),
      retraits: plan.retraits,
    });
  });
}

export async function calculerDetteDemission(
  membreId: string,
  moisDemission: Date,
  aujourdhui: Date,
): Promise<string> {
  const membre = await lireMembre(prisma, membreId);
  if (membre.statut === StatutMembre.DEMISSIONNAIRE || membre.moisDemission) {
    throw new ErreurMetier("Ce membre a déjà démissionné.");
  }
  if (monthKey(moisDemission) < monthKey(membre.moisAdhesion)) {
    throw new ErreurMetier("Le mois de démission est avant le mois d'adhésion.");
  }

  const entree = await chargerEntreeLedger(membreId);
  const situation = etat({
    ...entree,
    membre: { ...entree.membre, moisDemission },
    dateRef: aujourdhui,
  });
  return texteDetteRestante(situation.montantDu, libelleSituation(situation));
}

export async function demissionnerMembre(
  acteurId: string,
  membreId: string,
  moisDemission: Date,
  aujourdhui: Date,
): Promise<void> {
  await ecrire(async (tx) => {
    const membre = await lireMembre(tx, membreId);
    if (membre.statut === StatutMembre.DEMISSIONNAIRE || membre.moisDemission) {
      throw new ErreurMetier("Ce membre a déjà démissionné.");
    }
    if (monthKey(moisDemission) < monthKey(membre.moisAdhesion)) {
      throw new ErreurMetier(
        "Le mois de démission est avant le mois d'adhésion.",
      );
    }

    await tx.membre.update({
      where: { id: membreId },
      data: {
        statut: StatutMembre.DEMISSIONNAIRE,
        moisDemission,
      },
    });
    await recalculerMembre(membreId, tx);
    const entree = await chargerEntreeLedger(membreId, tx);
    const situation = etat({ ...entree, dateRef: aujourdhui });
    await auditer(tx, acteurId, "MEMBRE_DEMISSIONNAIRE", membreId, {
      moisDemission: monthKey(moisDemission),
      montantDu: situation.montantDu,
    });
  });
}

export async function enregistrerSoldeOuverture(
  acteurId: string,
  saisie: { membreId: string; montant: number; motif: string },
): Promise<void> {
  await ecrire(async (tx) => {
    const membre = await lireMembre(tx, saisie.membreId);
    const nombre = await tx.versement.count({
      where: {
        membreId: saisie.membreId,
        type: VersementType.COTISATION,
      },
    });
    let action = "SOLDE_OUVERTURE";
    let motif: string | null = null;
    if (nombre > 0) {
      const acteur = await tx.membre.findUnique({
        where: { id: acteurId },
        select: { roles: true },
      });
      if (!acteur?.roles.includes(Role.ADMIN)) {
        throw new ErreurMetier(
          "Ce solde est verrouillé : un versement de cotisation existe déjà. Seul un administrateur peut le modifier, avec un motif.",
        );
      }
      const propre = saisie.motif.trim();
      if (propre.length < MOTIF_DEVERROUILLAGE_MIN) {
        throw new ErreurMetier(
          `Indiquez un motif d'au moins ${MOTIF_DEVERROUILLAGE_MIN} caractères.`,
          {
            motif: `Indiquez un motif d'au moins ${MOTIF_DEVERROUILLAGE_MIN} caractères.`,
          },
        );
      }
      action = "SOLDE_OUVERTURE_DEVERROUILLE";
      motif = propre;
    }

    await tx.membre.update({
      where: { id: saisie.membreId },
      data: { soldeOuverture: saisie.montant },
    });
    await recalculerMembre(saisie.membreId, tx);
    await auditer(tx, acteurId, action, saisie.membreId, {
      avant: membre.soldeOuverture,
      apres: saisie.montant,
      ...(motif ? { motif } : {}),
    });
  });
}

export async function reinitialiserPinMembre(
  acteurId: string,
  membreId: string,
  conserverSessionId: string | null,
): Promise<{ pin: string; texte: string; lien: string }> {
  const pin = genererPinProvisoire();
  const pinHash = await hacherPin(pin);

  return ecrire(async (tx) => {
    const membre = await lireMembre(tx, membreId);
    await tx.membre.update({
      where: { id: membreId },
      data: {
        pinHash,
        pinLongueur: pin.length,
        pinAChanger: false,
        echecsConnexion: 0,
        bloqueJusqua: null,
      },
    });
    await tx.session.deleteMany({
      where: {
        membreId,
        ...(conserverSessionId ? { id: { not: conserverSessionId } } : {}),
      },
    });
    await recalculerMembre(membreId, tx);
    await auditer(tx, acteurId, "PIN_REINITIALISE", membreId, {});
    const reglages = await tx.reglages.findUnique({
      where: { id: 1 },
      select: { nomAssociation: true },
    });
    const texte = textePinProvisoire({
      prenom: membre.prenom,
      pin,
      nomAssociation: reglages?.nomAssociation,
    });
    return {
      pin,
      texte,
      lien: lienWhatsApp(membre.telephone, texte),
    };
  });
}

function telephoneDejaPris(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function modifierIdentiteMembre(
  acteurId: string,
  saisie: {
    membreId: string;
    nom: string;
    prenom: string;
    telephone: string;
    dateNaissance: Date;
  },
  aujourdhui: Date,
): Promise<void> {
  if (saisie.dateNaissance.getTime() > aujourdhui.getTime()) {
    throw new ErreurMetier(
      "La date de naissance ne peut pas être dans le futur.",
      { jour: "La date de naissance ne peut pas être dans le futur." },
    );
  }

  await ecrire(async (tx) => {
    const membre = await lireMembre(tx, saisie.membreId);
    const autre = await tx.membre.findFirst({
      where: {
        telephone: saisie.telephone,
        NOT: { id: saisie.membreId },
      },
      select: { id: true },
    });
    if (autre) {
      throw new ErreurMetier(
        "Ce numéro est déjà utilisé par un autre membre.",
        { telephone: "Ce numéro est déjà utilisé par un autre membre." },
      );
    }

    try {
      await tx.membre.update({
        where: { id: saisie.membreId },
        data: {
          nom: saisie.nom.trim(),
          prenom: saisie.prenom.trim(),
          telephone: saisie.telephone,
          dateNaissance: saisie.dateNaissance,
        },
      });
    } catch (error) {
      if (telephoneDejaPris(error)) {
        throw new ErreurMetier(
          "Ce numéro est déjà utilisé par un autre membre.",
          { telephone: "Ce numéro est déjà utilisé par un autre membre." },
        );
      }
      throw error;
    }

    await recalculerMembre(saisie.membreId, tx);
    await auditer(tx, acteurId, "IDENTITE_MODIFIEE", saisie.membreId, {
      avant: {
        nom: membre.nom,
        prenom: membre.prenom,
        telephone: membre.telephone,
        dateNaissance: toIsoDate(membre.dateNaissance),
      },
      apres: {
        nom: saisie.nom.trim(),
        prenom: saisie.prenom.trim(),
        telephone: saisie.telephone,
        dateNaissance: toIsoDate(saisie.dateNaissance),
      },
    });
  });
}
