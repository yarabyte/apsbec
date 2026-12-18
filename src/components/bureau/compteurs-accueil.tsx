import Link from "next/link";

import { IconeChevron } from "@/components/app-shell/icone-nav";
import { Pastille } from "@/components/membres/pastille";
import type { Pastille as PastilleEtat } from "@/lib/ledger/types";
import { formatFCFA, formatMontant } from "@/lib/money";

export function CompteursAccueil({
  compteurs,
}: {
  compteurs: {
    href: string;
    libelle: string;
    valeur: number;
    pastille?: PastilleEtat;
  }[];
}) {
  return (
    <ul className="surface overflow-hidden">
      {compteurs.map((compteur) => (
        <li key={compteur.href} className="border-b border-border last:border-b-0">
          <Link
            href={compteur.href}
            className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="flex min-w-0 items-center gap-3">
              {compteur.pastille ? (
                <Pastille pastille={compteur.pastille} taille="sm" />
              ) : null}
              <span className="min-w-0 text-sm leading-snug">{compteur.libelle}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-lg font-semibold tabular-nums">
                {compteur.valeur.toLocaleString("fr-FR")}
              </span>
              <IconeChevron className="size-4 text-muted-foreground" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CaisseAccueil({
  solde,
  encaisseMois,
}: {
  solde: number;
  encaisseMois: number;
}) {
  const negatif = solde < 0;

  return (
    <section className="overflow-hidden rounded-xl bg-accent text-accent-foreground shadow-md" aria-labelledby="titre-caisse">
      <div className="px-5 py-5">
        <h2 id="titre-caisse" className="text-sm font-medium">
          Solde de caisse
        </h2>
        <p
          className={
            negatif
              ? "mt-2 text-4xl font-semibold tracking-tight text-warning tabular-nums"
              : "mt-2 text-4xl font-semibold tracking-tight tabular-nums"
          }
        >
          {formatMontant(solde)}
        </p>
        <p className="mt-1 text-sm">FCFA</p>
      </div>
      <Link
        href="/caisse"
        className="flex min-h-12 items-center justify-between gap-3 bg-black/15 px-5 text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
      >
        <span>Encaissé ce mois</span>
        <span className="tabular-nums">{formatFCFA(encaisseMois)}</span>
      </Link>
    </section>
  );
}
