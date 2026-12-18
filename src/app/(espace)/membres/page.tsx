import type { Metadata } from "next";
import { Role, StatutMembre } from "@prisma/client";

import { ListeMembres } from "@/components/membres/liste-membres";
import { ROLES_VOIR_MEMBRES } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { formatFCFA } from "@/lib/money";
import { comparerNoms, lireFiltre, type LigneListe } from "@/lib/membres/liste";
import { formatPhone } from "@/lib/phone";
import { chargerTousLesEtats } from "@/server/ledger-service";

export const metadata: Metadata = {
  title: "Membres",
};

export default async function PageMembres({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string }>;
}) {
  const session = await requireRole(...ROLES_VOIR_MEMBRES);
  const { filtre } = await searchParams;
  const peutValiderDemandes =
    session.membre.roles.includes(Role.ADMIN) ||
    session.membre.roles.includes(Role.TRESORIER);
  const [etats, demandesEnAttente] = await Promise.all([
    chargerTousLesEtats(todayDouala()),
    peutValiderDemandes
      ? prisma.membre.count({ where: { statut: StatutMembre.EN_ATTENTE } })
      : Promise.resolve(0),
  ]);
  const lignes: LigneListe[] = etats
    .map((etat) => ({
      id: etat.id,
      nom: etat.nom,
      prenom: etat.prenom,
      telephone: etat.telephone,
      telephoneAffiche: formatPhone(etat.telephone),
      statut: etat.statut,
      pastille: etat.pastille,
      montantDu: formatFCFA(etat.montantDu),
    }))
    .sort(comparerNoms);

  return (
    <ListeMembres
      lignes={lignes}
      filtreInitial={lireFiltre(filtre)}
      demandesEnAttente={demandesEnAttente}
    />
  );
}
