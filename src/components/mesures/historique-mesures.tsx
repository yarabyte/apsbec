"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { supprimerMesure } from "@/app/(espace)/mesures/actions";
import { Button } from "@/components/ui/button";
import { notifierSucces } from "@/components/ui/notifier";
import { formatDate } from "@/lib/dates";
import type { MesureAffichee } from "@/server/mesures";

export function HistoriqueMesures({
  mesures,
}: {
  mesures: MesureAffichee[];
}) {
  const router = useRouter();
  const [enCours, startTransition] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);
  const [cible, setCible] = useState<string | null>(null);

  function retirer(id: string) {
    setErreur(null);
    setCible(id);
    startTransition(async () => {
      const resultat = await supprimerMesure({ id });
      setCible(null);
      if (!resultat.ok) {
        setErreur(resultat.message ?? "Impossible de retirer cette mesure.");
        return;
      }
      notifierSucces("Mesure retirée.");
      router.refresh();
    });
  }

  if (mesures.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Aucune mesure enregistrée pour ce type.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {erreur ? (
        <p className="text-sm text-destructive" role="alert">
          {erreur}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {mesures.map((mesure) => (
          <li
            key={mesure.id}
            className="flex items-center gap-3 rounded-xl bg-card px-3 py-3 surface"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold tabular-nums">{mesure.valeurTexte}</p>
              <p className="text-sm text-muted-foreground">
                {formatDate(mesure.datePrise)}
                {mesure.note ? ` · ${mesure.note}` : ""}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-12 shrink-0 text-destructive"
              disabled={enCours && cible === mesure.id}
              onClick={() => retirer(mesure.id)}
            >
              Retirer
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
