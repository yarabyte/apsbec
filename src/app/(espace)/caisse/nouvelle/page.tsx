import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { FormulaireDepense } from "@/components/depenses/formulaire-depense";
import { EtatVide } from "@/components/ui/etat-vide";
import { requireRole } from "@/lib/auth/session";
import { todayDouala, toIsoDate } from "@/lib/dates";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Nouvelle dépense",
};

export default async function PageNouvelleDepense() {
  await requireRole(Role.TRESORIER);
  const categories = await prisma.categorieDepense.findMany({
    where: { actif: true },
    select: { id: true, nom: true },
    orderBy: { nom: "asc" },
  });

  if (categories.length === 0) {
    return (
      <EtatVide>
        Aucune catégorie active. Un administrateur doit en ajouter une.
      </EtatVide>
    );
  }

  return (
    <FormulaireDepense
      aujourdhui={toIsoDate(todayDouala())}
      categories={categories}
    />
  );
}
