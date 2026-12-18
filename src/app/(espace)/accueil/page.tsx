import type { Metadata } from "next";
import Link from "next/link";
import { DepenseStatut, StatutMembre } from "@prisma/client";

import { CaisseAccueil, CompteursAccueil } from "@/components/bureau/compteurs-accueil";
import { peutConsulterJournal, ROLES_BUREAU } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { resumeAccueil } from "@/server/caisse";
import { chargerTousLesEtats } from "@/server/ledger-service";

export const metadata: Metadata = {
  title: "Accueil",
};

export default async function PageAccueil() {
  const session = await requireRole(...ROLES_BUREAU);
  const aujourdhui = todayDouala();
  const [etats, demandes, depenses, caisse] = await Promise.all([
    chargerTousLesEtats(aujourdhui),
    prisma.membre.count({ where: { statut: StatutMembre.EN_ATTENTE } }),
    prisma.depense.count({ where: { statut: DepenseStatut.A_VALIDER } }),
    resumeAccueil(aujourdhui),
  ]);

  let actifs = 0;
  let aJour = 0;
  let alerte = 0;
  let retard = 0;
  for (const etat of etats) {
    if (etat.statut !== "ACTIF") continue;
    actifs += 1;
    if (etat.pastille === "A_JOUR") aJour += 1;
    else if (etat.pastille === "ALERTE") alerte += 1;
    else retard += 1;
  }

  return (
    <div className="flex flex-col gap-6">
      <CompteursAccueil
        compteurs={[
          { href: "/membres?filtre=actifs", libelle: "Membres actifs", valeur: actifs },
          {
            href: "/membres?filtre=a-jour",
            libelle: "À jour",
            valeur: aJour,
            pastille: "A_JOUR",
          },
          {
            href: "/membres?filtre=alerte",
            libelle: "Alerte",
            valeur: alerte,
            pastille: "ALERTE",
          },
          {
            href: "/membres?filtre=retard",
            libelle: "En retard",
            valeur: retard,
            pastille: "RETARD",
          },
          {
            href: "/membres/demandes",
            libelle: "Demandes en attente",
            valeur: demandes,
          },
          {
            href: "/depenses",
            libelle: "Dépenses à valider",
            valeur: depenses,
          },
        ]}
      />
      <CaisseAccueil solde={caisse.solde} encaisseMois={caisse.encaisseMois} />
      {peutConsulterJournal(session.membre.roles) ? (
        <Link
          href="/reglages/journal"
          className="surface inline-flex min-h-12 items-center px-4 text-sm font-semibold"
        >
          Journal d&apos;audit
        </Link>
      ) : null}
    </div>
  );
}
