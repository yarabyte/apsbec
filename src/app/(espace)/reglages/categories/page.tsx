import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { CategoriesDepenses } from "@/components/reglages/categories";
import { EcranSectionReglage } from "@/components/reglages/ecran-section";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Catégories",
};

export default async function PageCategories() {
  await requireRole(Role.ADMIN);
  const vue = await chargerReglages(todayDouala());

  return (
    <EcranSectionReglage description="Libellés utilisés lors de la saisie des dépenses.">
      <CategoriesDepenses categories={vue.categories} />
    </EcranSectionReglage>
  );
}
