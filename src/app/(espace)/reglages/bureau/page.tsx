import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { ComptesBureau } from "@/components/reglages/comptes-bureau";
import { EcranSectionReglage } from "@/components/reglages/ecran-section";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Comptes du bureau",
};

export default async function PageBureau() {
  await requireRole(Role.ADMIN);
  const vue = await chargerReglages(todayDouala());

  return (
    <EcranSectionReglage description="Attribuez ou retirez les rôles Admin, Trésorier, Président et Bureau.">
      <ComptesBureau
        candidats={vue.candidats}
        nombreAdmins={vue.nombreAdmins}
      />
    </EcranSectionReglage>
  );
}
