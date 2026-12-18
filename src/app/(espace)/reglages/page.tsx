import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { LienReglage } from "@/components/reglages/lien-reglage";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Réglages",
};

const ENTREES = [
  {
    href: "/reglages/tarifs",
    libelle: "Tarifs",
    description: "Inscription et mensualité, avec date d’effet.",
  },
  {
    href: "/reglages/paiement",
    libelle: "Paiement",
    description: "Jour limite, seuil de retard, numéro du trésorier.",
  },
  {
    href: "/reglages/caisse",
    libelle: "Caisse",
    description: "Solde initial de démarrage.",
  },
  {
    href: "/reglages/inscription",
    libelle: "Lien d’inscription",
    description: "À partager dans le groupe WhatsApp.",
  },
  {
    href: "/reglages/categories",
    libelle: "Catégories de dépenses",
    description: "Libellés utilisés pour les dépenses.",
  },
  {
    href: "/reglages/bureau",
    libelle: "Comptes du bureau",
    description: "Attribuer Admin, Trésorier, Président, Bureau.",
  },
  {
    href: "/reglages/journal",
    libelle: "Journal d’audit",
    description: "Historique des actions sensibles.",
  },
] as const;

export default async function PageReglages() {
  await requireRole(Role.ADMIN);

  return (
    <nav aria-label="Réglages" className="flex flex-col gap-2">
      {ENTREES.map((entree) => (
        <LienReglage
          key={entree.href}
          href={entree.href}
          libelle={entree.libelle}
          description={entree.description}
        />
      ))}
    </nav>
  );
}
