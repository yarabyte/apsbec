import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { CartesAValider } from "@/components/depenses/cartes-a-valider";
import { requireRole } from "@/lib/auth/session";
import { formatDate } from "@/lib/dates";
import { formatFCFA } from "@/lib/money";
import { chargerDepensesAValider } from "@/server/depenses";

export const metadata: Metadata = {
  title: "Dépenses à valider",
};

export default async function PageDepenses() {
  const session = await requireRole(Role.PRESIDENT);
  const depenses = await chargerDepensesAValider(session.membre.id);

  return (
    <CartesAValider
      depenses={depenses.map((depense) => ({
        id: depense.id,
        montant: formatFCFA(depense.montant),
        categorie: depense.categorie,
        motif: depense.motif,
        date: formatDate(depense.date),
        auteur: depense.auteur,
        aMoi: depense.aMoi,
        aPhoto: depense.aPhoto,
      }))}
    />
  );
}
