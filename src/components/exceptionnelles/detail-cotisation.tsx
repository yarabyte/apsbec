import Link from "next/link";

import {
  AjoutParticipant,
  BoutonCloture,
  BoutonRetirer,
} from "@/components/exceptionnelles/actions-detail";
import { BarreProgression } from "@/components/exceptionnelles/barre-progression";
import { Button } from "@/components/ui/button";
import { libelleCollecte, type StatutParticipant } from "@/lib/exceptionnelles/calcul";
import type { DetailCotisation as DonneesDetail } from "@/server/exceptionnelles";
import { cn } from "@/lib/utils";

const STYLES: Record<StatutParticipant, string> = {
  paye: "bg-primary/15 text-accent",
  partiel: "bg-warning text-warning-foreground",
  rien: "bg-destructive/10 text-destructive",
};

export function DetailCotisation({
  detail,
  peutEncaisser,
}: {
  detail: DonneesDetail;
  peutEncaisser: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/exceptionnelles"
        className="inline-flex min-h-12 items-center text-sm font-medium text-primary"
      >
        Toutes les cotisations
      </Link>

      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-xl font-semibold break-words">
            {detail.titre}
          </h2>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-1 text-xs font-medium",
              detail.cloturee
                ? "bg-muted text-foreground"
                : "bg-primary/15 text-accent",
            )}
          >
            {detail.cloturee ? "Clôturée" : "Ouverte"}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          {detail.libelleType}
          {detail.dateLimite ? ` · Limite ${detail.dateLimite}` : ""}
        </p>
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Collecté </span>
          {libelleCollecte(detail.collecte, detail.attendu)}
        </p>
        {detail.pourcent !== null ? (
          <div className="flex items-center gap-3">
            <BarreProgression pourcent={detail.pourcent} />
            <span className="w-12 shrink-0 text-right text-sm tabular-nums">
              {detail.pourcent}&nbsp;%
            </span>
          </div>
        ) : null}
      </header>

      {detail.cloturee ? null : <BoutonCloture cotisationId={detail.id} />}

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">
          Participants ({detail.participants.length})
        </h2>
        {detail.participants.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun participant.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card surface">
            {detail.participants.map((participant) => {
              const encaisser =
                peutEncaisser &&
                !detail.cloturee &&
                (participant.reste === null || participant.reste > 0);
              const actions = (encaisser ? 1 : 0) + (participant.peutRetirer ? 1 : 0);
              return (
                <li key={participant.id} className="flex flex-col gap-3 px-4 py-3">
                  <div className="flex flex-col gap-2">
                    <p className="font-medium">{participant.nomAffiche}</p>
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span
                        className={cn(
                          "inline-flex h-7 items-center rounded-full px-2 text-xs font-medium",
                          STYLES[participant.statut],
                        )}
                      >
                        {participant.libelleStatut}
                      </span>
                      <span className="tabular-nums">{participant.libelleMontant}</span>
                    </p>
                  </div>
                  {actions > 0 ? (
                    <div
                      className={cn(
                        "grid gap-2",
                        actions === 2 ? "grid-cols-2" : "grid-cols-1",
                      )}
                    >
                      {encaisser ? (
                        <Button asChild className="w-full">
                          <Link
                            href={`/encaisser?membre=${participant.id}&pour=${detail.id}`}
                          >
                            Encaisser
                          </Link>
                        </Button>
                      ) : null}
                      {participant.peutRetirer ? (
                        <BoutonRetirer
                          cotisationId={detail.id}
                          membreId={participant.id}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {detail.cloturee ? null : (
        <AjoutParticipant cotisationId={detail.id} candidats={detail.candidats} />
      )}
    </div>
  );
}
