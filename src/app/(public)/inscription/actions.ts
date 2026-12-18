"use server";

import { Prisma, Role, StatutMembre } from "@prisma/client";

import { adresseIp } from "@/lib/auth/adresse-ip";
import {
  MESSAGE_NUMERO_CONNU,
  MESSAGE_TROP_D_INSCRIPTIONS,
} from "@/lib/auth/constantes";
import { limiteurInscription } from "@/lib/auth/limite-inscription";
import { hacherPin } from "@/lib/auth/pin";
import {
  champsDepuisZod,
  creerSchemaInscription,
  dateNaissance,
} from "@/lib/auth/schemas";
import { todayDouala } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";

export type ResultatInscription =
  | { ok: true }
  | { ok: false; message?: string; champs?: Record<string, string> };

export async function inscrire(donnees: unknown): Promise<ResultatInscription> {
  const aujourdhui = todayDouala();
  const analyse = creerSchemaInscription(aujourdhui).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const date = dateNaissance(
    Number(analyse.data.annee),
    Number(analyse.data.mois),
    Number(analyse.data.jour),
  );
  if (!date || date.getTime() > aujourdhui.getTime()) {
    return {
      ok: false,
      champs: { jour: "Indiquez une date de naissance valide." },
    };
  }

  let telephone: string;
  try {
    telephone = normalizePhone(analyse.data.telephone);
  } catch {
    return {
      ok: false,
      champs: { telephone: "Indiquez un numéro WhatsApp valide." },
    };
  }

  if (!limiteurInscription().consommer(await adresseIp(), Date.now())) {
    return { ok: false, message: MESSAGE_TROP_D_INSCRIPTIONS };
  }

  if (analyse.data.site.trim() !== "") {
    return { ok: true };
  }

  const pinHash = await hacherPin(analyse.data.pin);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.membre.create({
        data: {
          nom: analyse.data.nom,
          prenom: analyse.data.prenom,
          telephone,
          dateNaissance: date,
          pinHash,
          pinLongueur: analyse.data.pin.length,
          roles: [Role.MEMBRE],
          statut: StatutMembre.EN_ATTENTE,
          cotisant: true,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { ok: false, champs: { telephone: MESSAGE_NUMERO_CONNU } };
    }
    throw error;
  }

  return { ok: true };
}
