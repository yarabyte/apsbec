"use server";

import { revalidatePath } from "next/cache";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { destinationApresConnexion } from "@/lib/auth/roles";
import { exigePinSix } from "@/lib/auth/pin";
import { requireSession } from "@/lib/auth/session";
import { creerSchemaChangementPin } from "@/lib/espace/pin-schema";
import { changerPinMembre } from "@/server/espace-membre";

export type ResultatPin =
  | { ok: true; vers: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

export async function changerPin(donnees: unknown): Promise<ResultatPin> {
  const session = await requireSession();
  const analyse = creerSchemaChangementPin(
    exigePinSix(session.membre.roles),
  ).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await changerPinMembre(session.membre.id, {
    ancien: analyse.data.ancien,
    nouveau: analyse.data.nouveau,
  });
  if (!resultat.ok) return resultat;
  revalidatePath("/ma-situation");
  return { ok: true, vers: destinationApresConnexion(session.membre.roles) };
}
