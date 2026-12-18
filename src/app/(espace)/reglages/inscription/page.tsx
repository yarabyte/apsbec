import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { BoutonsPartage } from "@/components/reglages/boutons-partage";
import { EcranSectionReglage } from "@/components/reglages/ecran-section";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Lien d’inscription",
};

export default async function PageInscriptionReglage() {
  await requireRole(Role.ADMIN);
  const vue = await chargerReglages(todayDouala());

  return (
    <EcranSectionReglage description="À partager dans le groupe WhatsApp pour les nouvelles demandes.">
      <BoutonsPartage
        url={vue.inscription.url}
        message={vue.inscription.message}
      />
    </EcranSectionReglage>
  );
}
