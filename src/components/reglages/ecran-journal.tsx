import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EtatVide } from "@/components/ui/etat-vide";
import { classeChamp } from "@/components/reglages/champ";
import { ACTIONS_JOURNAL, lienJournal } from "@/lib/reglages/journal";
import type { VueJournal } from "@/server/journal";

export function EcranJournal({ vue }: { vue: VueJournal }) {
  const precedent = lienJournal({
    action: vue.action,
    q: vue.q,
    page: vue.page - 1,
  });
  const suivant = lienJournal({
    action: vue.action,
    q: vue.q,
    page: vue.page + 1,
  });

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/accueil"
        className="inline-flex min-h-12 items-center text-sm font-medium text-primary"
      >
        Retour à l&apos;accueil
      </Link>

      <form method="get" className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="filtre-action" className="text-sm font-medium">
            Type d&apos;action
          </label>
          <select
            id="filtre-action"
            name="action"
            defaultValue={vue.action}
            className={classeChamp}
          >
            <option value="">Toutes</option>
            {ACTIONS_JOURNAL.map((action) => (
              <option key={action.id} value={action.id}>
                {action.libelle}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="filtre-membre" className="text-sm font-medium">
            Membre
          </label>
          <input
            id="filtre-membre"
            name="q"
            type="search"
            defaultValue={vue.q}
            placeholder="Nom, prénom ou numéro"
            autoComplete="off"
            className={classeChamp}
          />
        </div>
        <Button type="submit" size="lg" className="w-full">
          Filtrer
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">{vue.compte}</p>
      {vue.filtreSansMembre ? (
        <p className="text-sm text-muted-foreground">
          Aucun membre ne correspond à la recherche.
        </p>
      ) : null}

      {vue.lignes.length === 0 ? (
        <EtatVide>Aucune entrée pour ce filtre.</EtatVide>
      ) : (
        <ul className="flex flex-col gap-3">
          {vue.lignes.map((ligne) => (
            <li key={ligne.id}>
              <article className="flex flex-col gap-1 rounded-xl bg-card p-4 surface">
                <p className="text-sm text-muted-foreground tabular-nums">{ligne.quand}</p>
                <h2 className="text-sm font-semibold">{ligne.action}</h2>
                <p className="text-sm">{ligne.acteur}</p>
                {ligne.concerne ? (
                  <p className="text-sm text-muted-foreground">Membre : {ligne.concerne}</p>
                ) : null}
                {ligne.resume ? (
                  <p className="text-sm break-words">{ligne.resume}</p>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground tabular-nums">
          Page {vue.page} sur {vue.pages}
        </p>
        <div className="grid grid-cols-2 gap-3">
          {vue.page > 1 ? (
            <Button asChild variant="outline" className="w-full">
              <Link href={precedent}>Précédent</Link>
            </Button>
          ) : (
            <Button type="button" variant="outline" className="w-full" disabled>
              Précédent
            </Button>
          )}
          {vue.page < vue.pages ? (
            <Button asChild variant="outline" className="w-full">
              <Link href={suivant}>Suivant</Link>
            </Button>
          ) : (
            <Button type="button" variant="outline" className="w-full" disabled>
              Suivant
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
