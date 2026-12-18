import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { EcranSectionReglage } from "@/components/reglages/ecran-section";
import { FormulairePaiement } from "@/components/reglages/formulaire-paiement";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Paiement",
};

export default async function PagePaiement() {
  await requireRole(Role.ADMIN);
  const vue = await chargerReglages(todayDouala());

  return (
    <EcranSectionReglage description="Jour limite, seuil de retard et numéro du trésorier.">
      <FormulairePaiement
        jourLimite={vue.paiement.jourLimite}
        seuilRetardMois={vue.paiement.seuilRetardMois}
        telephone={vue.paiement.telephone}
      />
    </EcranSectionReglage>
  );
}
