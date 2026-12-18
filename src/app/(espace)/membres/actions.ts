"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import {
  schemaAnnulation,
  type ResultatAnnulation,
} from "@/lib/encaissement/schema";
import { annulerVersement as annulerEnBase } from "@/server/encaissement";

export async function annulerVersement(
  donnees: unknown,
): Promise<ResultatAnnulation> {
  const session = await requireRole(Role.TRESORIER);
  const analyse = schemaAnnulation.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await annulerEnBase(
    session.membre.id,
    analyse.data.versementId,
    analyse.data.motif,
  );
  if (!resultat.ok) return resultat;

  revalidatePath("/accueil");
  revalidatePath("/membres");
  revalidatePath(`/membres/${resultat.membreId}`);
  revalidatePath(`/encaisser/recu/${analyse.data.versementId}`);

  return { ok: true, texte: resultat.texte, lien: resultat.lien };
}
