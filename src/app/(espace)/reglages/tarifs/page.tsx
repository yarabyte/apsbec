import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { EcranSectionReglage } from "@/components/reglages/ecran-section";
import { FormulaireTarif } from "@/components/reglages/formulaire-tarif";
import { Badge } from "@/components/ui/badge";
import { EtatVide } from "@/components/ui/etat-vide";
import { requireRole } from "@/lib/auth/session";
import { monthKey, toIsoDate, todayDouala } from "@/lib/dates";
import { premierJourMoisSuivant } from "@/lib/reglages/tarifs";
import { chargerReglages } from "@/server/reglages";

export const metadata: Metadata = {
  title: "Tarifs",
};

export default async function PageTarifs() {
  await requireRole(Role.ADMIN);
  const aujourdhui = todayDouala();
  const vue = await chargerReglages(aujourdhui);

  return (
    <EcranSectionReglage description="Un changement prend effet au plus tôt le 1er du mois suivant. Les mois passés gardent leur tarif.">
      {vue.tarifs.length === 0 ? (
        <EtatVide>Aucun tarif.</EtatVide>
      ) : (
        <ul className="flex flex-col gap-2">
          {vue.tarifs.map((tarif) => (
            <li
              key={tarif.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-secondary/40 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold">{tarif.libelleType}</p>
                <p className="mt-0.5 text-base font-semibold tabular-nums">
                  {tarif.montant}
                </p>
                <p className="text-sm text-muted-foreground">{tarif.mois}</p>
              </div>
              <Badge
                variant={tarif.statut === "En vigueur" ? "default" : "outline"}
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
    </EcranSectionReglage>
  );
}
