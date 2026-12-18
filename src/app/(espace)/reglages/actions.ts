"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { parseMontant } from "@/lib/money";
import { todayDouala } from "@/lib/dates";
import {
  creerSchemaTarif,
  lireSaisieTarif,
  schemaBasculeCategorie,
  schemaCaisse,
  schemaCategorie,
  schemaPaiement,
  schemaRenommerCategorie,
  schemaRole,
  schemaSupprimerCategorie,
  type ResultatReglage,
} from "@/lib/reglages/schema";
import {
  ajouterCategorie,
  ajouterTarif,
  basculerCategorie,
  enregistrerPaiement,
  enregistrerSoldeInitial,
  modifierRole,
  renommerCategorie,
  supprimerCategorie,
} from "@/server/reglages";

function rafraichir() {
  revalidatePath("/reglages");
  revalidatePath("/reglages/journal");
  revalidatePath("/accueil");
  revalidatePath("/caisse");
  revalidatePath("/listes");
  revalidatePath("/membres");
  revalidatePath("/ma-situation");
}

export async function ajouterTarifAction(donnees: unknown): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = creerSchemaTarif(todayDouala()).safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await ajouterTarif(
    session.membre.id,
    lireSaisieTarif(analyse.data),
    todayDouala(),
  );
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function enregistrerPaiementAction(
  donnees: unknown,
): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaPaiement.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await enregistrerPaiement(session.membre.id, analyse.data);
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function enregistrerSoldeInitialAction(
  donnees: unknown,
): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaCaisse.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await enregistrerSoldeInitial(session.membre.id, {
    soldeInitial: parseMontant(analyse.data.soldeInitial),
    motif: analyse.data.motif,
  });
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function ajouterCategorieAction(
  donnees: unknown,
): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaCategorie.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await ajouterCategorie(session.membre.id, analyse.data.nom);
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function basculerCategorieAction(
  donnees: unknown,
): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaBasculeCategorie.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, message: "Catégorie introuvable." };
  }

  const resultat = await basculerCategorie(
    session.membre.id,
    analyse.data.id,
    analyse.data.actif,
  );
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function renommerCategorieAction(
  donnees: unknown,
): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaRenommerCategorie.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await renommerCategorie(
    session.membre.id,
    analyse.data.id,
    analyse.data.nom,
  );
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function supprimerCategorieAction(
  donnees: unknown,
): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaSupprimerCategorie.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, message: "Catégorie introuvable." };
  }

  const resultat = await supprimerCategorie(
    session.membre.id,
    analyse.data.id,
  );
  if (resultat.ok) rafraichir();
  return resultat;
}

export async function modifierRoleAction(donnees: unknown): Promise<ResultatReglage> {
  const session = await requireRole(Role.ADMIN);
  const analyse = schemaRole.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await modifierRole(
    session.membre.id,
    analyse.data.membreId,
    analyse.data.role,
    analyse.data.attribuer,
  );
  if (resultat.ok) rafraichir();
  return resultat;
}
