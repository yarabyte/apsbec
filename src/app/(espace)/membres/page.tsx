import type { Metadata } from "next";

import { ListeMembres } from "@/components/membres/liste-membres";
import { ROLES_BUREAU } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { formatFCFA } from "@/lib/money";
import { comparerNoms, lireFiltre, type LigneListe } from "@/lib/membres/liste";
import { chargerTousLesEtats } from "@/server/ledger-service";

export const metadata: Metadata = {
  title: "Membres",
};

export default async function PageMembres({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string }>;
}) {
  await requireRole(...ROLES_BUREAU);
  const { filtre } = await searchParams;
  const etats = await chargerTousLesEtats(todayDouala());
  const lignes: LigneListe[] = etats
    .map((etat) => ({
      id: etat.id,
      nom: etat.nom,
      prenom: etat.prenom,
      telephone: etat.telephone,
      statut: etat.statut,
      pastille: etat.pastille,
      montantDu: formatFCFA(etat.montantDu),
    }))
    .sort(comparerNoms);

  return <ListeMembres lignes={lignes} filtreInitial={lireFiltre(filtre)} />;
}
