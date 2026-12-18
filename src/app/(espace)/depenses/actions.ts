"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { champsDepuisZod } from "@/lib/auth/schemas";
import { requireRole } from "@/lib/auth/session";
import {
  schemaDecisionDepense,
  schemaRejetDepense,
  type ResultatAction,
} from "@/lib/depenses/schema";
import { deciderDepense } from "@/server/depenses";

function rafraichir() {
  revalidatePath("/caisse");
  revalidatePath("/accueil");
  revalidatePath("/depenses");
}

export async function validerDepense(donnees: unknown): Promise<ResultatAction> {
  const session = await requireRole(Role.PRESIDENT);
  const analyse = schemaDecisionDepense.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await deciderDepense({
    acteurId: session.membre.id,
    depenseId: analyse.data.depenseId,
    decision: "VALIDEE",
  });
  if (!resultat.ok) return { ok: false, message: resultat.message };

  rafraichir();
  return { ok: true };
}

export async function rejeterDepense(donnees: unknown): Promise<ResultatAction> {
  const session = await requireRole(Role.PRESIDENT);
  const analyse = schemaRejetDepense.safeParse(donnees);
  if (!analyse.success) {
    return { ok: false, champs: champsDepuisZod(analyse.error) };
  }

  const resultat = await deciderDepense({
    acteurId: session.membre.id,
    depenseId: analyse.data.depenseId,
    decision: "REJETEE",
    motifRejet: analyse.data.motif,
  });
  if (!resultat.ok) return { ok: false, message: resultat.message };

  rafraichir();
  return { ok: true };
}
