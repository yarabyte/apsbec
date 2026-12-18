import Link from "next/link";

import { ApercuListe } from "@/components/listes/apercu-liste";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { libelleCaracteres } from "@/lib/whatsapp/liste";
import type { OngletListe, VueListes } from "@/server/listes";
import { cn } from "@/lib/utils";

const champ =
  "h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function hrefListe(
  onglet: OngletListe,
  date: string,
  cotisationId: string | null,
): string {
  const params = new URLSearchParams();
  params.set("onglet", onglet);
  params.set("date", date);
  if (onglet === "exceptionnelles" && cotisationId) {
    params.set("cotisation", cotisationId);
  }
  return `/listes?${params.toString()}`;
}

export function EcranListes({ vue }: { vue: VueListes }) {
  return (
    <div className="flex flex-col gap-6">
      <nav
        aria-label="Type de liste"
        className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
      >
        {(
          [
            ["cotisations", "Cotisations"],
            ["exceptionnelles", "Exceptionnelles"],
          ] as const
        ).map(([onglet, libelle]) => {
          const actif = vue.onglet === onglet;
          return (
            <Link
              key={onglet}
              href={hrefListe(onglet, vue.date, vue.cotisationId)}
              aria-current={actif ? "page" : undefined}
              className={cn(
                "flex h-12 items-center justify-center rounded-md px-2 text-center text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                actif
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {libelle}
            </Link>
          );
        })}
      </nav>

      <form
        key={`${vue.onglet}-${vue.date}-${vue.cotisationId ?? ""}`}
        action="/listes"
        method="get"
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="onglet" value={vue.onglet} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="date-reference">Date de référence</Label>
          <input
            id="date-reference"
            name="date"
            type="date"
            required
            autoComplete="off"
            defaultValue={vue.date}
            className={champ}
          />
        </div>
        {vue.onglet === "exceptionnelles" && vue.options.length > 0 ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="cotisation-liste">Cotisation</Label>
            <select
              id="cotisation-liste"
              name="cotisation"
              defaultValue={vue.cotisationId ?? vue.options[0]?.id}
              className={champ}
            >
              {vue.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.cloturee ? `${option.titre} (clôturée)` : option.titre}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <Button type="submit" variant="outline" className="w-full">
          Afficher
        </Button>
      </form>

      {vue.erreur ? (
        <p role="alert" className="text-sm text-destructive">
          {vue.erreur}
        </p>
      ) : null}
      {vue.information ? (
        <p className="text-sm text-muted-foreground">{vue.information}</p>
      ) : null}
      {vue.texte ? (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold">Message à envoyer</h2>
            <p className="text-sm text-muted-foreground">
              Gras et italique tels qu&apos;ils apparaîtront dans WhatsApp.
            </p>
          </div>
          <ApercuListe
            texte={vue.texte}
            compte={libelleCaracteres(vue.texte.length)}
            messages={vue.messages}
          />
        </section>
      ) : null}
    </div>
  );
}
