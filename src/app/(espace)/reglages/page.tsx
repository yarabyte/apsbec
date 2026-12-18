import type { Metadata } from "next";
import { Role } from "@prisma/client";
import Banknote from "lucide-react/icons/banknote";
import CalendarClock from "lucide-react/icons/calendar-clock";
import ClipboardList from "lucide-react/icons/clipboard-list";
import Link2 from "lucide-react/icons/link-2";
import Tags from "lucide-react/icons/tags";
import Users from "lucide-react/icons/users";
import Wallet from "lucide-react/icons/wallet";

import { LienReglage } from "@/components/reglages/lien-reglage";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Réglages",
};

const classeIcone = "size-5";

const ENTREES = [
  {
    href: "/reglages/tarifs",
    libelle: "Tarifs",
    description: "Inscription et mensualité, avec date d’effet.",
    icone: <Banknote className={classeIcone} aria-hidden />,
  },
  {
    href: "/reglages/paiement",
    libelle: "Paiement",
    description: "Jour limite, seuil de retard, numéro du trésorier.",
    icone: <CalendarClock className={classeIcone} aria-hidden />,
  },
  {
    href: "/reglages/caisse",
    libelle: "Caisse",
    description: "Solde initial de démarrage.",
    icone: <Wallet className={classeIcone} aria-hidden />,
  },
  {
    href: "/reglages/inscription",
    libelle: "Lien d’inscription",
    description: "À partager dans le groupe WhatsApp.",
    icone: <Link2 className={classeIcone} aria-hidden />,
  },
  {
    href: "/reglages/categories",
    libelle: "Catégories de dépenses",
    description: "Libellés utilisés pour les dépenses.",
    icone: <Tags className={classeIcone} aria-hidden />,
  },
  {
    href: "/reglages/bureau",
    libelle: "Comptes du bureau",
    description: "Attribuer Admin, Trésorier, Président, Bureau.",
    icone: <Users className={classeIcone} aria-hidden />,
  },
  {
    href: "/reglages/journal",
    libelle: "Journal d’audit",
    description: "Historique des actions sensibles.",
    icone: <ClipboardList className={classeIcone} aria-hidden />,
  },
];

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
          icone={entree.icone}
        />
      ))}
    </nav>
  );
}
