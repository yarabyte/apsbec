import type { Metadata } from "next";

import { EcranConnexion } from "@/components/auth/ecran-connexion";
import { FormulaireConnexion } from "@/components/auth/formulaire-connexion";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Connexion",
};

export default async function PageConnexion() {
  const reglages = await prisma.reglages.findUnique({ where: { id: 1 } });
  const telephone = reglages?.telephoneTresorier?.replace(/\D/g, "") ?? "";

  return (
    <EcranConnexion>
      <FormulaireConnexion
        lienTresorier={telephone ? `https://wa.me/${telephone}` : null}
      />
    </EcranConnexion>
  );
}
