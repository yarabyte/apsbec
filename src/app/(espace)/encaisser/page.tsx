import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { FormulaireEncaissement } from "@/components/encaissement/formulaire-encaissement";
import { requireRole } from "@/lib/auth/session";
import { todayDouala, toIsoDate } from "@/lib/dates";
import { CIBLE_COTISATION } from "@/lib/encaissement/schema";
import { formatFCFA } from "@/lib/money";
import { comparerNoms } from "@/lib/membres/liste";
import { ciblesOuvertes } from "@/server/exceptionnelles";
import { chargerTousLesEtats } from "@/server/ledger-service";

export const metadata: Metadata = {
  title: "Encaisser",
};

export default async function PageEncaisser({
  searchParams,
}: {
  searchParams: Promise<{ membre?: string; pour?: string }>;
}) {
  await requireRole(Role.TRESORIER);
  const { membre, pour } = await searchParams;
  const aujourdhui = todayDouala();
  const [etats, cibles] = await Promise.all([
    chargerTousLesEtats(aujourdhui),
    ciblesOuvertes(),
  ]);
  const membres = etats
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
  const pourDemande = typeof pour === "string" ? pour : CIBLE_COTISATION;
  const cible = cibles.find((ligne) => ligne.id === pourDemande) ?? null;
  const pourInitial = cible ? cible.id : CIBLE_COTISATION;
  const pourInvalide =
    typeof pour === "string" && pour !== CIBLE_COTISATION && cible === null;
  const demande = typeof membre === "string" ? membre : null;
  const dansRoster = demande
    ? (membres.find((ligne) => ligne.id === demande) ?? null)
    : null;
  const horsCible =
    cible !== null &&
    dansRoster !== null &&
    !cible.membreIds.includes(dansRoster.id);

  return (
    <FormulaireEncaissement
      aujourdhui={toIsoDate(aujourdhui)}
      jeton={crypto.randomUUID()}
      membres={membres}
      cibles={cibles}
      pourInitial={pourInitial}
      pourInvalide={pourInvalide}
      membreInitial={horsCible ? null : dansRoster}
      membreInconnu={demande !== null && dansRoster === null}
      membreHorsCible={horsCible}
    />
  );
}
