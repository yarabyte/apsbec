import Link from "next/link";

import { BarreProgression } from "@/components/exceptionnelles/barre-progression";
import { EtatVide } from "@/components/ui/etat-vide";
import { Button } from "@/components/ui/button";
import { libelleCollecte } from "@/lib/exceptionnelles/calcul";
import type { LigneCotisation } from "@/server/exceptionnelles";

function Carte({ ligne }: { ligne: LigneCotisation }) {
  return (
    <li>
      <Link
        href={`/exceptionnelles/${ligne.id}`}
        className="flex min-h-12 flex-col gap-3 rounded-xl bg-card p-4 surface touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 font-medium break-words">{ligne.titre}</p>
          {ligne.cloturee ? (
            <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs font-medium">
              Clôturée
            </span>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {ligne.libelleType}
          {ligne.dateLimite ? ` · Limite ${ligne.dateLimite}` : ""}
        </p>
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Collecté </span>
          {libelleCollecte(ligne.collecte, ligne.attendu)}
        </p>
        {ligne.pourcent !== null ? (
          <div className="flex items-center gap-3">
            <BarreProgression pourcent={ligne.pourcent} />
            <span className="w-12 shrink-0 text-right text-sm tabular-nums">
              {ligne.pourcent}&nbsp;%
            </span>
          </div>
        ) : null}
      </Link>
    </li>
  );
}

function Groupe({
  titre,
  lignes,
}: {
  titre: string;
  lignes: LigneCotisation[];
}) {
  if (lignes.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{titre}</h2>
      <ul className="flex flex-col gap-3">
        {lignes.map((ligne) => (
          <Carte key={ligne.id} ligne={ligne} />
        ))}
      </ul>
    </section>
  );
}

export function ListeCotisations({ lignes }: { lignes: LigneCotisation[] }) {
  const ouvertes = lignes.filter((ligne) => !ligne.cloturee);
  const cloturees = lignes.filter((ligne) => ligne.cloturee);

  return (
    <div className="flex flex-col gap-6">
      <Button asChild size="lg" className="w-full">
        <Link href="/exceptionnelles/nouvelle">Nouvelle cotisation</Link>
      </Button>
      {lignes.length === 0 ? (
        <EtatVide>Aucune cotisation exceptionnelle pour le moment.</EtatVide>
      ) : (
        <>
          <Groupe titre="Ouvertes" lignes={ouvertes} />
          <Groupe titre="Clôturées" lignes={cloturees} />
        </>
      )}
    </div>
  );
}
