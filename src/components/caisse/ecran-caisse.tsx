import Link from "next/link";

import { SelecteurMois } from "@/components/caisse/selecteur-mois";
import { BadgeStatut } from "@/components/depenses/badge-statut";
import { PhotoJustificatif } from "@/components/depenses/photo-justificatif";
import { Button } from "@/components/ui/button";
import { EtatVide } from "@/components/ui/etat-vide";
import type { VueCaisse } from "@/server/caisse";
import { formatDate } from "@/lib/dates";
import { formatFCFA, formatMontant } from "@/lib/money";
import { cn } from "@/lib/utils";

export function EcranCaisse({
  vue,
  peutSaisir,
}: {
  vue: VueCaisse;
  peutSaisir: boolean;
}) {
  const negatif = vue.solde < 0;

  return (
    <div className={cn("flex flex-col gap-6", peutSaisir && "pb-24")}>
      <section
        className={cn(
          "rounded-xl px-4 py-5",
          negatif
            ? "bg-destructive text-primary-foreground"
            : "bg-accent text-accent-foreground",
        )}
        aria-labelledby="titre-solde"
      >
        <h2 id="titre-solde" className="text-sm font-medium">
          Solde de caisse
        </h2>
        <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums leading-none">
          {formatMontant(vue.solde)}
        </p>
        <p className="mt-1 text-sm">FCFA</p>
      </section>

      <section
        className={cn(
          "rounded-xl px-4 py-4",
          vue.enAttente > 0
            ? "bg-warning text-warning-foreground"
            : "bg-card surface",
        )}
        aria-labelledby="titre-attente"
      >
        <h2 id="titre-attente" className="text-sm font-medium">
          En attente de validation
        </h2>
        <p className="mt-1 text-lg font-semibold tabular-nums">
          {formatFCFA(vue.enAttente)}
        </p>
        <p className="text-sm">
          {vue.enAttente > 0
            ? "Ce montant n'est pas encore retiré du solde."
            : "Aucune dépense en attente."}
        </p>
      </section>

      <SelecteurMois mois={vue.mois} options={vue.optionsMois} />

      <section className="flex flex-col gap-3" aria-labelledby="titre-mois">
        <h2 id="titre-mois" className="text-base font-semibold">
          {vue.libelleMois}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex min-h-24 flex-col gap-1 rounded-xl bg-card p-4 surface">
            <p className="text-sm text-muted-foreground">Entrées</p>
            <p className="text-lg font-semibold tabular-nums leading-tight">
              {formatMontant(vue.entreesMois)}
            </p>
            <p className="text-xs text-muted-foreground">FCFA</p>
          </div>
          <div className="flex min-h-24 flex-col gap-1 rounded-xl bg-card p-4 surface">
            <p className="text-sm text-muted-foreground">Sorties</p>
            <p className="text-lg font-semibold tabular-nums leading-tight">
              {formatMontant(vue.sortiesMois)}
            </p>
            <p className="text-xs text-muted-foreground">FCFA</p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="titre-categories">
        <h2 id="titre-categories" className="text-base font-semibold">
          Sorties par catégorie
        </h2>
        {vue.repartition.length === 0 ? (
          <EtatVide>Aucune sortie validée ce mois.</EtatVide>
        ) : (
          <ul className="flex flex-col gap-2">
            {vue.repartition.map((ligne) => (
              <li
                key={ligne.categorieId}
                className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 surface"
              >
                <span className="min-w-0 text-sm">{ligne.nom}</span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatFCFA(ligne.montant)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="titre-depenses">
        <h2 id="titre-depenses" className="text-base font-semibold">
          Dépenses
        </h2>
        {vue.depenses.length === 0 ? (
          <EtatVide>Aucune dépense ce mois.</EtatVide>
        ) : (
          <ul className="flex flex-col gap-3">
            {vue.depenses.map((depense) => (
              <li key={depense.id}>
                <article className="flex gap-3 rounded-xl bg-card p-4 surface">
                  {depense.aPhoto ? (
                    <PhotoJustificatif id={depense.id} libelle={depense.motif} />
                  ) : null}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="min-w-0 text-sm font-semibold">
                        {depense.categorieNom}
                      </h3>
                      <BadgeStatut statut={depense.statut} />
                    </div>
                    <p className="text-base font-semibold tabular-nums">
                      {formatFCFA(depense.montant)}
                    </p>
                    <p className="text-sm break-words">{depense.motif}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(depense.date)}
                    </p>
                    {depense.motifRejet ? (
                      <p className="text-sm break-words text-destructive">
                        Rejet : {depense.motifRejet}
                      </p>
                    ) : null}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      {peutSaisir ? (
        <div className="barre-action">
          <div className="mx-auto w-full max-w-3xl">
            <Button asChild size="lg" className="w-full">
              <Link href="/caisse/nouvelle">Nouvelle dépense</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
