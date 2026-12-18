"use server";

import { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import {
  creerSchemaAjoutMesure,
  parserAjoutMesure,
  schemaRetraitMesure,
} from "@/lib/mesures/schema";
import { ajouterMesure, retirerMesure } from "@/server/mesures";

export type ResultatMesure =
  | { ok: true }
  | { ok: false; message?: string; champs?: Record<string, string> };

export async function creerMesure(donnees: unknown): Promise<ResultatMesure> {
  const session = await requireRole(Role.MEMBRE);
  const analyse = creerSchemaAjoutMesure(todayDouala()).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  await ajouterMesure(session.membre.id, parserAjoutMesure(analyse.data));
  revalidatePath("/mesures");
  return { ok: true };
}

export async function supprimerMesure(
  donnees: unknown,
): Promise<ResultatMesure> {
  const session = await requireRole(Role.MEMBRE);
  const analyse = schemaRetraitMesure.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await retirerMesure(session.membre.id, analyse.data.id);
  if (!resultat.ok) return resultat;
  revalidatePath("/mesures");
  return { ok: true };
}
