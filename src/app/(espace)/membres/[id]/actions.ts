"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { dateNaissance, champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { soldeDepuisSaisie } from "@/lib/membres/schemas";
import {
  creerSchemaIdentite,
  creerSchemaSolde,
  dateMois,
  schemaDemission,
  schemaMembreSeul,
  schemaSuspension,
} from "@/lib/membres/statuts-schema";
import { normalizePhone } from "@/lib/phone";
import { ErreurMetier } from "@/server/statuts-membre";
import {
  calculerDetteDemission,
  demissionnerMembre,
  enregistrerSoldeOuverture,
  modifierIdentiteMembre,
  reactiverMembre,
  reinitialiserPinMembre,
  suspendreMembre,
} from "@/server/statuts-membre";

export type ResultatFiche =
  | { ok: true }
  | { ok: false; message?: string; champs?: Record<string, string> };

export type ResultatPin =
  | { ok: true; pin: string; texte: string; lien: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

export type ResultatApercu =
  | { ok: true; cle: string; texte: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

function echec(error: unknown): {
  ok: false;
  message?: string;
  champs?: Record<string, string>;
} {
  if (error instanceof ErreurMetier) {
    if (error.champs) return { ok: false, champs: error.champs };
    return { ok: false, message: error.message };
  }
  throw error;
}

function rafraichir(membreId: string) {
  revalidatePath("/accueil");
  revalidatePath("/membres");
  revalidatePath(`/membres/${membreId}`);
  revalidatePath("/ma-situation");
}

export async function suspendre(donnees: unknown): Promise<ResultatFiche> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaSuspension.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const debut = dateMois(analyse.data.anneeDebut, analyse.data.moisDebut);
  const fin = analyse.data.sansFin
    ? null
    : dateMois(analyse.data.anneeFin, analyse.data.moisFin);
  if (!debut || (!analyse.data.sansFin && !fin)) {
    return { ok: false, message: "Choisissez les mois de la suspension." };
  }

  try {
    await suspendreMembre(session.membre.id, {
      membreId: analyse.data.membreId,
      moisDebut: debut,
      moisFin: fin,
      motif: analyse.data.motif,
    });
  } catch (error) {
    return echec(error);
  }

  rafraichir(analyse.data.membreId);
  return { ok: true };
}

export async function reactiver(donnees: unknown): Promise<ResultatFiche> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaMembreSeul.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  try {
    await reactiverMembre(
      session.membre.id,
      analyse.data.membreId,
      todayDouala(),
    );
  } catch (error) {
    return echec(error);
  }

  rafraichir(analyse.data.membreId);
  return { ok: true };
}

export async function apercuDemission(donnees: unknown): Promise<ResultatApercu> {
  await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaDemission.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const mois = dateMois(analyse.data.annee, analyse.data.mois);
  if (!mois) {
    return { ok: false, message: "Choisissez le mois de démission." };
  }

  try {
    const texte = await calculerDetteDemission(
      analyse.data.membreId,
      mois,
      todayDouala(),
    );
    return {
      ok: true,
      cle: `${analyse.data.annee}-${analyse.data.mois}`,
      texte,
    };
  } catch (error) {
    return echec(error);
  }
}

export async function demissionner(donnees: unknown): Promise<ResultatFiche> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaDemission.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const mois = dateMois(analyse.data.annee, analyse.data.mois);
  if (!mois) {
    return { ok: false, message: "Choisissez le mois de démission." };
  }

  try {
    await demissionnerMembre(
      session.membre.id,
      analyse.data.membreId,
      mois,
      todayDouala(),
    );
  } catch (error) {
    return echec(error);
  }

  rafraichir(analyse.data.membreId);
  return { ok: true };
}

export async function enregistrerSolde(donnees: unknown): Promise<ResultatFiche> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = creerSchemaSolde(false).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  let montant: number;
  try {
    montant = soldeDepuisSaisie(analyse.data.montant, analyse.data.sens);
  } catch {
    return { ok: false, champs: { montant: "Indiquez un montant entier." } };
  }

  try {
    await enregistrerSoldeOuverture(session.membre.id, {
      membreId: analyse.data.membreId,
      montant,
      motif: analyse.data.motif,
    });
  } catch (error) {
    return echec(error);
  }

  rafraichir(analyse.data.membreId);
  return { ok: true };
}

export async function reinitialiserPin(donnees: unknown): Promise<ResultatPin> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const analyse = schemaMembreSeul.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  try {
    const resultat = await reinitialiserPinMembre(
      session.membre.id,
      analyse.data.membreId,
      session.membre.id === analyse.data.membreId ? session.id : null,
    );
    rafraichir(analyse.data.membreId);
    return { ok: true, ...resultat };
  } catch (error) {
    return echec(error);
  }
}

export async function modifierIdentite(donnees: unknown): Promise<ResultatFiche> {
  const session = await requireRole(Role.ADMIN, Role.TRESORIER);
  const aujourdhui = todayDouala();
  const analyse = creerSchemaIdentite(aujourdhui).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const date = dateNaissance(
    Number(analyse.data.annee),
    Number(analyse.data.mois),
    Number(analyse.data.jour),
  );
  if (!date) {
    return { ok: false, champs: { jour: "Cette date n'existe pas." } };
  }

  let telephone: string;
  try {
    telephone = normalizePhone(analyse.data.telephone);
  } catch {
    return {
      ok: false,
      champs: { telephone: "Numéro de téléphone invalide." },
    };
  }

  try {
    await modifierIdentiteMembre(
      session.membre.id,
      {
        membreId: analyse.data.membreId,
        nom: analyse.data.nom,
        prenom: analyse.data.prenom,
        telephone,
        dateNaissance: date,
      },
      aujourdhui,
    );
  } catch (error) {
    return echec(error);
  }

  rafraichir(analyse.data.membreId);
  return { ok: true };
}
