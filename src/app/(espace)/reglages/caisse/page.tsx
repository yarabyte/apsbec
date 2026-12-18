import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { EcranSectionReglage } from "@/components/reglages/ecran-section";
import { FormulaireCaisse } from "@/components/reglages/formulaire-caisse";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Caisse",
};

export default async function PageCaisseReglage() {
  await requireRole(Role.ADMIN);
  const vue = await chargerReglages(todayDouala());

  return (
    <EcranSectionReglage description="Solde initial de démarrage. Un motif est demandé à chaque modification.">
      <FormulaireCaisse soldeInitial={vue.soldeInitial} />
    </EcranSectionReglage>
  );
}
