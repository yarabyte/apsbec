import Link from "next/link";

import { EtatVide } from "@/components/ui/etat-vide";
import { cn } from "@/lib/utils";
import type { LigneRecu } from "@/server/espace-membre";

export function ListeRecus({ recus }: { recus: LigneRecu[] }) {
  if (recus.length === 0) {
    return (
      <EtatVide>Aucun reçu pour le moment.</EtatVide>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {recus.map((recu) => (
        <li key={recu.id}>
          <Link
            href={`/mes-recus/${recu.id}`}
            className="flex min-h-12 flex-col justify-center gap-1 rounded-xl bg-card p-4 surface touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <p className={cn("text-sm break-words", recu.annule && "line-through")}>
              {recu.ligne}
            </p>
            {recu.annule ? (
              <p className="text-sm text-destructive">
                Annulé
                {recu.motif ? ` : ${recu.motif}` : ""}
              </p>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
