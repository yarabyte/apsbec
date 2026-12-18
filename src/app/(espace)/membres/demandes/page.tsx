import type { Metadata } from "next";
import { Role, StatutMembre } from "@prisma/client";

import { CartesDemandes } from "@/components/membres/cartes-demandes";
import { requireRole } from "@/lib/auth/session";
import { formatDate, monthKey, todayDouala } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { nomAffiche } from "@/lib/membres/liste";
import { formatPhone, lienWhatsApp } from "@/lib/phone";

export const metadata: Metadata = {
  title: "Demandes",
};

function anneesProposees(aujourdhui: Date): string[] {
  const annee = Number(monthKey(aujourdhui).slice(0, 4));
  const liste: string[] = [];
  for (let valeur = Math.min(2026, annee); valeur <= annee + 1; valeur += 1) {
    liste.push(String(valeur));
  }
  return liste;
}

export default async function PageDemandes() {
  await requireRole(Role.ADMIN, Role.TRESORIER);
  const aujourdhui = todayDouala();
  const demandes = await prisma.membre.findMany({
    where: { statut: StatutMembre.EN_ATTENTE },
    select: {
      id: true,
      nom: true,
      prenom: true,
      telephone: true,
      dateDemande: true,
    },
    orderBy: { dateDemande: "asc" },
  });

  return (
    <CartesDemandes
      annees={anneesProposees(aujourdhui)}
      demandes={demandes.map((demande) => {
        const cle = monthKey(demande.dateDemande);
        const [annee, mois] = cle.split("-");
        return {
          id: demande.id,
          nomAffiche: nomAffiche(demande.nom, demande.prenom),
          telephoneAffiche: formatPhone(demande.telephone),
          lienWhatsApp: lienWhatsApp(demande.telephone),
          dateAffichee: formatDate(demande.dateDemande),
          mois: String(Number(mois)),
          annee: annee ?? "",
        };
      })}
    />
  );
}
