"use server";

import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/db";
import {
  MESSAGE_BLOQUE,
  MESSAGE_COMPTE_FERME,
  MESSAGE_EN_ATTENTE,
  MESSAGE_IDENTIFIANTS,
} from "@/lib/auth/constantes";
import { evaluerConnexion } from "@/lib/auth/connexion";
import { verifierPin, verifierPinInconnu } from "@/lib/auth/pin";
import { destinationApresConnexion } from "@/lib/auth/roles";
import { champsDepuisZod, schemaConnexion } from "@/lib/auth/schemas";
import {
  enregistrerSession,
  poserCookieSession,
} from "@/lib/auth/session";

export type ResultatConnexion =
  | { ok: true; vers: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

export async function connecter(donnees: unknown): Promise<ResultatConnexion> {
  const analyse = schemaConnexion.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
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

  const maintenant = new Date();
  const membre = await prisma.membre.findUnique({ where: { telephone } });

  if (!membre) {
    await verifierPinInconnu(analyse.data.pin);
    return { ok: false, message: MESSAGE_IDENTIFIANTS };
  }

  const dejaBloque =
    membre.bloqueJusqua !== null &&
    membre.bloqueJusqua.getTime() > maintenant.getTime();
  const pinCorrect = dejaBloque
    ? false
    : await verifierPin(membre.pinHash, analyse.data.pin);

  const decision = evaluerConnexion({
    pinCorrect,
    statut: membre.statut,
    echecsConnexion: membre.echecsConnexion,
    bloqueJusqua: membre.bloqueJusqua,
    maintenant,
  });

  let jeton: string | null = null;
  let dureeMs = 0;

  await prisma.$transaction(async (tx) => {
    if (decision.maj) {
      await tx.membre.update({
        where: { id: membre.id },
        data: decision.maj,
      });
    }

    if (decision.type === "autorise") {
      const session = await enregistrerSession(
        tx,
        membre.id,
        membre.roles,
        maintenant,
      );
      jeton = session.jeton;
      dureeMs = session.dureeMs;
    }
  });

  if (decision.type === "autorise" && jeton) {
    await poserCookieSession(jeton, dureeMs);
    return {
      ok: true,
      vers: destinationApresConnexion(membre.roles, membre.pinAChanger),
    };
  }

  if (decision.type === "bloque") {
    return { ok: false, message: MESSAGE_BLOQUE };
  }
  if (decision.type === "en_attente") {
    return { ok: false, message: MESSAGE_EN_ATTENTE };
  }
  if (decision.type === "interdit") {
    return { ok: false, message: MESSAGE_COMPTE_FERME };
  }

  return { ok: false, message: MESSAGE_IDENTIFIANTS };
}
