"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { parseIsoDate } from "@/lib/dates";
import {
  schemaCloture,
  schemaCreation,
  schemaParticipant,
} from "@/lib/exceptionnelles/schema";
import {
  ajouterParticipant,
  cloturerCotisation,
  creerCotisation,
  retirerParticipant,
} from "@/server/exceptionnelles";

export type ResultatCreation =
  | { ok: true; id: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

export type ResultatSimple =
  | { ok: true }
  | { ok: false; message?: string };

function rafraichir(id: string) {
  revalidatePath("/exceptionnelles");
  revalidatePath(`/exceptionnelles/${id}`);
  revalidatePath("/encaisser");
}

export async function creer(donnees: unknown): Promise<ResultatCreation> {
  const session = await requireRole(Role.TRESORIER, Role.ADMIN);
  const analyse = schemaCreation.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const dateLimite =
    analyse.data.dateLimite.length === 0
      ? null
      : parseIsoDate(analyse.data.dateLimite);
  if (analyse.data.dateLimite.length > 0 && !dateLimite) {
    return { ok: false, champs: { dateLimite: "Indiquez une date valide." } };
  }

  const resultat = await creerCotisation(session.membre.id, {
    titre: analyse.data.titre,
    type: analyse.data.type,
    montant: analyse.data.montant,
    objectif: analyse.data.objectif,
    dateLimite,
    membreIds: analyse.data.membreIds,
  });
  if (!resultat.ok) return resultat;
  rafraichir(resultat.id);
  return resultat;
}

export async function ajouter(donnees: unknown): Promise<ResultatSimple> {
  await requireRole(Role.TRESORIER, Role.ADMIN);
  const analyse = schemaParticipant.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, message: "Données invalides." };
  }
  const resultat = await ajouterParticipant(
    analyse.data.cotisationId,
    analyse.data.membreId,
  );
  if (resultat.ok) rafraichir(analyse.data.cotisationId);
  return resultat;
}

export async function retirer(donnees: unknown): Promise<ResultatSimple> {
  await requireRole(Role.TRESORIER, Role.ADMIN);
  const analyse = schemaParticipant.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, message: "Données invalides." };
  }
  const resultat = await retirerParticipant(
    analyse.data.cotisationId,
    analyse.data.membreId,
  );
  if (resultat.ok) rafraichir(analyse.data.cotisationId);
  return resultat;
}

export async function cloturer(donnees: unknown): Promise<ResultatSimple> {
  await requireRole(Role.TRESORIER, Role.ADMIN);
  const analyse = schemaCloture.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, message: "Données invalides." };
  }
  const resultat = await cloturerCotisation(analyse.data.cotisationId);
  if (resultat.ok) rafraichir(analyse.data.cotisationId);
  return resultat;
}
