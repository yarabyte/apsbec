import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Role } from "@prisma/client";

import { BoutonsPartage } from "@/components/reglages/boutons-partage";
import { CategoriesDepenses } from "@/components/reglages/categories";
import { ComptesBureau } from "@/components/reglages/comptes-bureau";
import { FormulaireCaisse } from "@/components/reglages/formulaire-caisse";
import { FormulairePaiement } from "@/components/reglages/formulaire-paiement";
import { FormulaireTarif } from "@/components/reglages/formulaire-tarif";
import { Badge } from "@/components/ui/badge";
import { EtatVide } from "@/components/ui/etat-vide";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/session";
import { monthKey, toIsoDate, todayDouala } from "@/lib/dates";
import { premierJourMoisSuivant } from "@/lib/reglages/tarifs";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Réglages",
};

const SECTIONS = [
  { href: "#tarifs", libelle: "Tarifs" },
  { href: "#paiement", libelle: "Paiement" },
  { href: "#caisse", libelle: "Caisse" },
  { href: "#inscription", libelle: "Inscription" },
  { href: "#categories", libelle: "Catégories" },
  { href: "#bureau", libelle: "Bureau" },
] as const;

function Section({
  id,
  titre,
  description,
  children,
}: {
  id: string;
  titre: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="surface flex scroll-mt-24 flex-col gap-4 p-4"
      aria-labelledby={`titre-${id}`}
    >
      <div>
        <h2 id={`titre-${id}`} className="text-lg font-semibold tracking-tight">
          {titre}
        </h2>
        {description ? (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default async function PageReglages() {
  await requireRole(Role.ADMIN);
  const aujourdhui = todayDouala();
  const vue = await chargerReglages(aujourdhui);

  return (
    <div className="flex flex-col gap-5">
      <nav
        aria-label="Sections"
        className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 flex gap-2 overflow-x-auto border-b border-border bg-background/95 px-4 py-2 backdrop-blur [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SECTIONS.map((section) => (
          <a
            key={section.href}
            href={section.href}
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {section.libelle}
          </a>
        ))}
        <Link
          href="/reglages/journal"
          className="inline-flex h-11 shrink-0 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Journal
        </Link>
      </nav>

      <Section
        id="tarifs"
        titre="Tarifs"
        description="Un changement prend effet au plus tôt le 1er du mois suivant. Les mois passés gardent leur tarif."
      >
        {vue.tarifs.length === 0 ? (
          <EtatVide>Aucun tarif.</EtatVide>
        ) : (
          <ul className="flex flex-col gap-2">
            {vue.tarifs.map((tarif) => (
              <li
                key={tarif.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{tarif.libelleType}</p>
                  <p className="mt-0.5 text-base font-semibold tabular-nums">
                    {tarif.montant}
                  </p>
                  <p className="text-sm text-muted-foreground">{tarif.mois}</p>
                </div>
                <Badge
                  variant={
                    tarif.statut === "En vigueur" ? "default" : "outline"
                  }
                  className="h-7 shrink-0 px-2.5"
                >
                  {tarif.statut}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-border pt-4">
          <p className="mb-3 text-sm font-medium">Ajouter un tarif</p>
          <FormulaireTarif
            aujourdhui={toIsoDate(aujourdhui)}
            moisMin={monthKey(premierJourMoisSuivant(aujourdhui))}
          />
        </div>
      </Section>

      <Section
        id="paiement"
        titre="Paiement"
        description="Jour limite, seuil de retard et numéro du trésorier."
      >
        <FormulairePaiement
          jourLimite={vue.paiement.jourLimite}
          seuilRetardMois={vue.paiement.seuilRetardMois}
          telephone={vue.paiement.telephone}
        />
      </Section>

      <Section
        id="caisse"
        titre="Caisse"
        description="Solde initial de démarrage. Un motif est demandé à chaque modification."
      >
        <FormulaireCaisse soldeInitial={vue.soldeInitial} />
      </Section>

      <Section
        id="inscription"
        titre="Lien d'inscription"
        description="À partager dans le groupe WhatsApp pour les nouvelles demandes."
      >
        <BoutonsPartage
          url={vue.inscription.url}
          message={vue.inscription.message}
        />
      </Section>

      <Section id="categories" titre="Catégories de dépenses">
        <CategoriesDepenses categories={vue.categories} />
      </Section>

      <Section
        id="bureau"
        titre="Comptes du bureau"
        description="Rôles Admin, Trésorier et Président."
      >
        <ComptesBureau
          candidats={vue.candidats}
          nombreAdmins={vue.nombreAdmins}
        />
      </Section>

      <Button asChild size="lg" variant="outline" className="w-full">
        <Link href="/reglages/journal">Journal d&apos;audit</Link>
      </Button>
    </div>
  );
}
