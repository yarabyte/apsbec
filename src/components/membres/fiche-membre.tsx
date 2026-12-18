import Link from "next/link";
import MessageCircle from "lucide-react/icons/message-circle";
import Phone from "lucide-react/icons/phone";

import { GrilleMois } from "@/components/membres/grille-mois";
import { HistoriqueVersements } from "@/components/membres/historique-versements";
import { MenuFiche } from "@/components/membres/menu-fiche";
import { Pastille } from "@/components/membres/pastille";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CelluleGrille, Pastille as PastilleEtat } from "@/lib/ledger/types";
import { PASTILLES, type StatutListe } from "@/lib/membres/liste";
import type { ContexteFiche } from "@/lib/membres/statuts";
import { libelleStatutMembre } from "@/lib/membres/textes";
import { cn } from "@/lib/utils";

export function FicheMembre({
  id,
  nomAffiche,
  telephoneAffiche,
  lienAppel,
  lienWhatsApp,
  statut,
  pastille,
  montantDu,
  situation,
  annee,
  inscription,
  grille,
  versements,
  peutEncaisser,
  contexte,
}: {
  id: string;
  nomAffiche: string;
  telephoneAffiche: string;
  lienAppel: string;
  lienWhatsApp: string;
  statut: StatutListe;
  pastille: PastilleEtat;
  montantDu: string;
  situation: string;
  annee: number;
  inscription: string;
  grille: CelluleGrille[];
  versements: {
    id: string;
    ligne: string;
    annule: boolean;
    motif: string | null;
  }[];
  peutEncaisser: boolean;
  contexte: ContexteFiche | null;
}) {
  return (
    <div className={cn("flex flex-col gap-5", peutEncaisser && "pb-28")}>
      <header className="surface flex flex-col gap-4 p-4">
        <div className="flex items-start gap-3">
          <Pastille pastille={pastille} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h2 className="min-w-0 text-xl leading-snug font-semibold tracking-tight text-balance">
                {nomAffiche}
              </h2>
              {contexte ? <MenuFiche contexte={contexte} /> : null}
            </div>
            <a
              href={lienAppel}
              className="mt-1 inline-flex min-h-10 items-center text-sm tabular-nums text-muted-foreground underline-offset-4 hover:underline"
            >
              {telephoneAffiche}
            </a>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge
                variant={statut === "ACTIF" ? "default" : "secondary"}
                className="h-7 px-2.5 text-xs"
              >
                {libelleStatutMembre(statut)}
              </Badge>
              <span className="text-sm font-medium text-muted-foreground">
                {PASTILLES[pastille].libelle}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant="outline" size="lg" className="w-full gap-2">
            <a href={lienAppel}>
              <Phone aria-hidden className="size-4" />
              Appeler
            </a>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full gap-2">
            <a href={lienWhatsApp} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden className="size-4" />
              WhatsApp
            </a>
          </Button>
        </div>
      </header>

      <dl className="surface grid gap-4 p-4">
        <div>
          <dt className="text-sm text-muted-foreground">Montant dû</dt>
          <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
            {montantDu}
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
          <div>
            <dt className="text-sm text-muted-foreground">Retard ou avance</dt>
            <dd className="mt-1 text-sm font-medium leading-snug">{situation}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              Inscription {annee}
            </dt>
            <dd className="mt-1 text-sm font-medium leading-snug">
              {inscription}
            </dd>
          </div>
        </div>
      </dl>

      <div className="surface p-4">
        <GrilleMois annee={annee} grille={grille} />
      </div>

      <HistoriqueVersements
        versements={versements}
        peutAnnuler={peutEncaisser}
      />

      {peutEncaisser ? (
        <div className="barre-action">
          <div className="mx-auto w-full max-w-3xl">
            <Button asChild size="lg" className="w-full text-base">
              <Link href={`/encaisser?membre=${id}`}>Encaisser</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
