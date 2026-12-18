import Link from "next/link";

import { GrilleMois } from "@/components/membres/grille-mois";
import { Pastille } from "@/components/membres/pastille";
import { Button } from "@/components/ui/button";
import { PASTILLES } from "@/lib/membres/liste";
import type { EspaceSituation } from "@/server/espace-membre";

export function EcranSituation({ espace }: { espace: EspaceSituation }) {
  const lien = espace.lienTresorier;
  const situation = espace.situation;

  return (
    <div className="flex flex-col gap-6">
      {situation ? (
        <>
          <div className="flex flex-col items-center gap-3 py-2">
            <Pastille pastille={situation.pastille} taille="lg" />
            <p className="text-xl font-semibold">
              {PASTILLES[situation.pastille].libelle}
            </p>
          </div>

          <dl className="grid gap-4 rounded-xl bg-card p-4 surface">
            <div>
              <dt className="text-sm text-muted-foreground">Montant dû</dt>
              <dd className="text-4xl font-semibold tracking-tight tabular-nums">
                {situation.montantDu}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-sm text-muted-foreground">
                  Retard ou avance
                </dt>
                <dd className="text-sm font-medium">{situation.situation}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">
                  Inscription {situation.annee}
                </dt>
                <dd className="text-sm font-medium">{situation.inscription}</dd>
              </div>
            </div>
          </dl>

          <GrilleMois annee={situation.annee} grille={situation.grille} />
        </>
      ) : (
        <p className="text-sm leading-relaxed text-muted-foreground">
          Votre situation sera disponible dès que votre adhésion sera ouverte.
        </p>
      )}

      {lien ? (
        <Button
          asChild
          size="lg"
          className="h-auto min-h-14 w-full whitespace-normal px-4 text-center"
        >
          <a href={lien} target="_blank" rel="noopener noreferrer">
            Payer : contacter le trésorier
          </a>
        </Button>
      ) : (
        <p className="text-sm leading-relaxed text-muted-foreground">
          Le numéro du trésorier n&apos;est pas encore renseigné.
        </p>
      )}

      <Button asChild variant="outline" size="lg" className="w-full">
        <Link href="/ma-situation/pin">Changer mon code PIN</Link>
      </Button>
    </div>
  );
}
