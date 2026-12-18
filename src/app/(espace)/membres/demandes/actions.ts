"use server";

import { revalidatePath } from "next/cache";
import { Role, StatutMembre } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { monthKey } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  moisAdhesionDepuis,
  schemaRefus,
  schemaValidation,
  soldeDepuisSaisie,
} from "@/lib/membres/schemas";
import { recalculerMembre } from "@/server/ledger-service";

export type ResultatDemande =
  | { ok: true }
  | { ok: false; message?: string; champs?: Record<string, string> };

const MESSAGE_DEJA_TRAITEE =
  "Cette demande est introuvable ou déjà traitée.";

function rafraichir(membreId: string) {
  revalidatePath("/accueil");
  revalidatePath("/membres");
  revalidatePath("/membres/demandes");
  revalidatePath(`/membres/${membreId}`);
}

export async function validerInscription(
  donnees: unknown,
): Promise<ResultatDemande> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaValidation.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const data = analyse.data;
  let soldeOuverture = 0;
  if (data.ancien) {
    try {
      soldeOuverture = soldeDepuisSaisie(data.solde, data.sensSolde);
    } catch {
      return {
        ok: false,
        champs: { solde: "Indiquez un montant entier." },
      };
    }
  }

  const moisAdhesion = moisAdhesionDepuis(data);
  let traitee = false;

  await prisma.$transaction(async (tx) => {
    const maj = await tx.membre.updateMany({
      where: { id: data.membreId, statut: StatutMembre.EN_ATTENTE },
      data: {
        statut: StatutMembre.ACTIF,
        moisAdhesion,
        soldeOuverture,
        motifRefus: null,
        valideParId: session.membre.id,
        valideLe: new Date(),
      },
    });
    if (maj.count !== 1) return;

    traitee = true;
    await recalculerMembre(data.membreId, tx);
    await tx.journalAudit.create({
      data: {
        acteurId: session.membre.id,
        action: "INSCRIPTION_VALIDEE",
        entite: "Membre",
        entiteId: data.membreId,
        details: {
          moisAdhesion: monthKey(moisAdhesion),
          soldeOuverture,
          ancien: data.ancien,
        },
      },
    });
  });

  if (!traitee) {
    return { ok: false, message: MESSAGE_DEJA_TRAITEE };
  }

  rafraichir(data.membreId);
  return { ok: true };
}

export async function refuserInscription(
  donnees: unknown,
): Promise<ResultatDemande> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaRefus.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const data = analyse.data;
  let traitee = false;

  await prisma.$transaction(async (tx) => {
    const maj = await tx.membre.updateMany({
      where: { id: data.membreId, statut: StatutMembre.EN_ATTENTE },
      data: {
        statut: StatutMembre.REFUSE,
        motifRefus: data.motif,
        valideParId: session.membre.id,
        valideLe: new Date(),
      },
    });
    if (maj.count !== 1) return;

    traitee = true;
    await tx.journalAudit.create({
      data: {
        acteurId: session.membre.id,
        action: "INSCRIPTION_REFUSEE",
        entite: "Membre",
        entiteId: data.membreId,
        details: { motif: data.motif },
      },
    });
  });

  if (!traitee) {
    return { ok: false, message: MESSAGE_DEJA_TRAITEE };
  }

  rafraichir(data.membreId);
  return { ok: true };
}
