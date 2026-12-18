"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { parseIsoDate, todayDouala } from "@/lib/dates";
import {
  CIBLE_COTISATION,
  creerSchemaApercu,
  creerSchemaEncaissement,
  type ResultatApercu,
  type ResultatEncaissement,
} from "@/lib/encaissement/schema";
import {
  calculerApercu,
  calculerApercuExceptionnel,
  enregistrerVersement,
} from "@/server/encaissement";

function rafraichir(
  membreId: string,
  versementId: string,
  exceptionnelleId: string | null,
) {
  revalidatePath("/accueil");
  revalidatePath("/membres");
  revalidatePath(`/membres/${membreId}`);
  revalidatePath(`/encaisser/recu/${versementId}`);
  revalidatePath("/encaisser");
  if (exceptionnelleId) {
    revalidatePath("/exceptionnelles");
    revalidatePath(`/exceptionnelles/${exceptionnelleId}`);
  }
}

export async function previsualiser(donnees: unknown): Promise<ResultatApercu> {
  await requireRole(Role.TRESORIER);
  const analyse = creerSchemaApercu(todayDouala()).safeParse(donnees);
  if (!analyse.success) {
    const champs = champsDepuisZod(analyse.error);
    return {
      ok: false,
      message: Object.values(champs)[0] ?? "Données invalides.",
    };
  }

  const date = parseIsoDate(analyse.data.date);
  if (!date) return { ok: false, message: "Indiquez une date valide." };

  if (analyse.data.pour === CIBLE_COTISATION) {
    return calculerApercu({
      membreId: analyse.data.membreId,
      montant: analyse.data.montant,
      date,
    });
  }

  return calculerApercuExceptionnel({
    exceptionnelleId: analyse.data.pour,
    membreId: analyse.data.membreId,
    montant: analyse.data.montant,
  });
}

export async function encaisser(donnees: unknown): Promise<ResultatEncaissement> {
  const session = await requireRole(Role.TRESORIER);
  const analyse = creerSchemaEncaissement(todayDouala()).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const date = parseIsoDate(analyse.data.date);
  if (!date) {
    return { ok: false, champs: { date: "Indiquez une date valide." } };
  }

  const exceptionnelleId =
    analyse.data.pour === CIBLE_COTISATION ? null : analyse.data.pour;
  const resultat = await enregistrerVersement(
    {
      id: session.membre.id,
      nom: session.membre.nom,
      prenom: session.membre.prenom,
    },
    {
      membreId: analyse.data.membreId,
      montant: analyse.data.montant,
      mode: analyse.data.mode,
      reference: analyse.data.reference,
      date,
      jeton: analyse.data.jeton,
      exceptionnelleId,
    },
  );

  if (!resultat.ok) return resultat;

  rafraichir(resultat.membreId, resultat.versementId, exceptionnelleId);
  return { ok: true, versementId: resultat.versementId };
}
