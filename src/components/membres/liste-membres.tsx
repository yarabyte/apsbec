"use client";

import ChevronRight from "lucide-react/icons/chevron-right";
import Search from "lucide-react/icons/search";
import UserPlus from "lucide-react/icons/user-plus";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { IconePastille, Pastille } from "@/components/membres/pastille";
import { EtatVide } from "@/components/ui/etat-vide";
import { Input } from "@/components/ui/input";
import {
  PUCES_FILTRE,
  filtrerLignes,
  libelleCompte,
  libelleFiltre,
  nomAffiche,
  type FiltreMembre,
  type LigneListe,
} from "@/lib/membres/liste";
import { cn } from "@/lib/utils";

function libelleStatut(statut: LigneListe["statut"]): string | null {
  if (statut === "SUSPENDU") return "Suspendu";
  if (statut === "DEMISSIONNAIRE") return "Démissionnaire";
  return null;
}

function montantClasses(pastille: LigneListe["pastille"], zero: boolean): string {
  if (zero) return "text-muted-foreground";
  if (pastille === "RETARD") return "font-semibold text-destructive";
  if (pastille === "ALERTE") return "font-semibold text-foreground";
  return "font-medium text-foreground";
}

export function ListeMembres({
  lignes,
  filtreInitial,
  demandesEnAttente = 0,
}: {
  lignes: LigneListe[];
  filtreInitial: FiltreMembre;
  demandesEnAttente?: number;
}) {
  const [filtre, setFiltre] = useState(filtreInitial);
  const [recherche, setRecherche] = useState("");

  useEffect(() => {
    setFiltre(filtreInitial);
  }, [filtreInitial]);

  const visibles = useMemo(
    () => filtrerLignes(lignes, filtre, recherche),
    [lignes, filtre, recherche],
  );

  function choisir(suivant: FiltreMembre) {
    setFiltre(suivant);
    const url = suivant === "tous" ? "/membres" : `/membres?filtre=${suivant}`;
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="flex flex-col gap-3">
      {demandesEnAttente > 0 ? (
        <Link
          href="/membres/demandes"
          className="flex min-h-14 items-center gap-3 rounded-2xl bg-primary px-4 py-3 text-primary-foreground shadow-sm touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
            <UserPlus className="size-5" aria-hidden strokeWidth={1.75} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-tight">
              {demandesEnAttente === 1
                ? "1 demande à valider"
                : `${demandesEnAttente} demandes à valider`}
            </span>
            <span className="block text-xs text-primary-foreground/85">
              Touchez pour accepter ou refuser
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 opacity-90" aria-hidden />
        </Link>
      ) : null}

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
          strokeWidth={1.75}
        />
        <Input
          type="search"
          autoComplete="off"
          placeholder="Nom, prénom ou numéro"
          aria-label="Rechercher un membre"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
          className="h-12 pl-10"
        />
      </div>

      <div
        role="group"
        aria-label="Filtres"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PUCES_FILTRE.map((puce) => {
          const actif = filtre === puce.id;
          return (
            <button
              key={puce.id}
              type="button"
              aria-pressed={actif}
              aria-label={puce.aria}
              onClick={() => choisir(puce.id)}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                actif
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground",
              )}
            >
              {puce.pastille ? (
                <IconePastille pastille={puce.pastille} />
              ) : null}
              {puce.libelle}
            </button>
          );
        })}
      </div>

      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <p className="text-sm text-muted-foreground">
          {filtre === "tous" ? null : `${libelleFiltre(filtre)} · `}
          {libelleCompte(visibles.length)}
        </p>
      </div>

      {visibles.length === 0 ? (
        <EtatVide>
          {lignes.length === 0
            ? "Aucun membre."
            : "Aucun membre ne correspond."}
        </EtatVide>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-border/80 bg-card">
          {visibles.map((ligne, index) => {
            const statut = libelleStatut(ligne.statut);
            const zero =
              ligne.montantDu.replace(/[\s\u00A0\u202F]/g, "") === "0FCFA";
            return (
              <li
                key={ligne.id}
                className={cn(
                  index > 0 && "border-t border-border/70",
                )}
              >
                <Link
                  href={`/membres/${ligne.id}`}
                  className="flex min-h-14 items-center gap-3 px-3 py-2.5 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <Pastille pastille={ligne.pastille} taille="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold leading-tight">
                      {nomAffiche(ligne.nom, ligne.prenom)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {ligne.telephoneAffiche}
                      {statut ? ` · ${statut}` : null}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-right text-sm tabular-nums",
                      montantClasses(ligne.pastille, zero),
                    )}
                  >
                    {zero ? "À jour" : ligne.montantDu}
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden
                    strokeWidth={1.75}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
