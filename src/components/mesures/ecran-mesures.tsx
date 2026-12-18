import Link from "next/link";
import { TypeMesure } from "@prisma/client";

import { FormulaireMesure } from "@/components/mesures/formulaire-mesure";
import { GraphiqueEvolution } from "@/components/mesures/graphique-evolution";
import { HistoriqueMesures } from "@/components/mesures/historique-mesures";
import { PartageMesures } from "@/components/mesures/partage-mesures";
import { cn } from "@/lib/utils";
import {
  LIBELLES_TYPE,
  TYPES_MESURE,
  UNITES_TYPE,
} from "@/lib/mesures/unites";
import type { CarnetMesures } from "@/server/mesures";

export function EcranMesures({
  carnet,
  aujourdhui,
}: {
  carnet: CarnetMesures;
  aujourdhui: string;
}) {
  const unite = UNITES_TYPE[carnet.type];

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Vos mesures sont personnelles. Vous seul y avez accès ; partagez-les
        sur WhatsApp seulement si vous le souhaitez.
      </p>

      <nav
        className="grid grid-cols-3 gap-2"
        aria-label="Type de mesure"
      >
        {TYPES_MESURE.map((type) => {
          const actif = type === carnet.type;
          return (
            <Link
              key={type}
              href={`/mesures?type=${type}`}
              className={cn(
                "flex min-h-12 items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold transition-colors",
                actif
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground",
              )}
            >
              {LIBELLES_TYPE[type]}
            </Link>
          );
        })}
      </nav>

      <section className="flex flex-col gap-3 rounded-xl bg-card p-4 surface">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Dernière valeur</p>
            <p className="text-3xl font-semibold tabular-nums tracking-tight">
              {carnet.derniere?.valeurTexte ?? "—"}
            </p>
          </div>
          {carnet.variation ? (
            <p className="text-sm font-medium text-muted-foreground">
              vs préc. {carnet.variation}
            </p>
          ) : null}
        </div>
        <GraphiqueEvolution
          points={carnet.pointsGraphique}
          unite={unite}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Nouvelle mesure</h2>
        <FormulaireMesure
          key={carnet.type}
          type={carnet.type}
          aujourdhui={aujourdhui}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Historique</h2>
        <HistoriqueMesures mesures={carnet.mesures} />
      </section>

      {carnet.mesures.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Partager</h2>
          <PartageMesures texte={carnet.textePartage} />
        </section>
      ) : null}
    </div>
  );
}

export function typeDepuisRecherche(
  valeur: string | string[] | undefined,
): TypeMesure {
  const brut = Array.isArray(valeur) ? valeur[0] : valeur;
  if (brut === TypeMesure.TAILLE) return TypeMesure.TAILLE;
  if (brut === TypeMesure.TOUR_TAILLE) return TypeMesure.TOUR_TAILLE;
  return TypeMesure.POIDS;
}
