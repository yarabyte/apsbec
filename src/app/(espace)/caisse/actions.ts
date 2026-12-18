"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import { parseIsoDate, todayDouala } from "@/lib/dates";
import { TAILLE_MAX_ENVOI } from "@/lib/depenses/image";
import {
  creerSchemaDepense,
  type ResultatAction,
} from "@/lib/depenses/schema";
import { enregistrerDepense } from "@/server/depenses";

function texte(valeur: FormDataEntryValue | null): string {
  return typeof valeur === "string" ? valeur : "";
}

function rafraichir() {
  revalidatePath("/caisse");
  revalidatePath("/accueil");
  revalidatePath("/depenses");
}

export async function creerDepense(formData: FormData): Promise<ResultatAction> {
  const session = await requireRole(Role.TRESORIER);
  const montantBrut = texte(formData.get("montant"));
  const analyse = creerSchemaDepense(todayDouala()).safeParse({
    montant: montantBrut.trim() === "" ? Number.NaN : Number(montantBrut),
    categorieId: texte(formData.get("categorieId")),
    motif: texte(formData.get("motif")),
    date: texte(formData.get("date")),
  });
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const fichier = formData.get("justificatif");
  if (!(fichier instanceof File) || fichier.size === 0) {
    return {
      ok: false,
      champs: { justificatif: "Ajoutez la photo du justificatif." },
    };
  }
  if (fichier.size > TAILLE_MAX_ENVOI) {
    return {
      ok: false,
      champs: { justificatif: "La photo est trop lourde. Reprenez-la." },
    };
  }

  const date = parseIsoDate(analyse.data.date);
  if (!date) {
    return { ok: false, champs: { date: "Indiquez une date valide." } };
  }

  try {
    const resultat = await enregistrerDepense({
      acteurId: session.membre.id,
      montant: analyse.data.montant,
      categorieId: analyse.data.categorieId,
      motif: analyse.data.motif,
      date,
      image: Buffer.from(await fichier.arrayBuffer()),
    });
    if (!resultat.ok) return { ok: false, message: resultat.message };
  } catch (error) {
    console.error(error);
    return { ok: false, message: "La dépense n'a pas pu être enregistrée." };
  }

  rafraichir();
  return { ok: true };
}
