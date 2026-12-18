"use client";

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

export function ListeMembres({
  lignes,
  filtreInitial,
}: {
  lignes: LigneListe[];
  filtreInitial: FiltreMembre;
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
    <div className="flex flex-col gap-4">
      <Input
        type="search"
        autoComplete="off"
        placeholder="Nom, prénom ou numéro"
        aria-label="Rechercher un membre"
        value={recherche}
        onChange={(event) => setRecherche(event.target.value)}
      />
      <div
        role="group"
        aria-label="Filtres"
        className="flex flex-wrap gap-2"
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
                "inline-flex h-12 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                actif
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground",
              )}
            >
              {puce.pastille ? <IconePastille pastille={puce.pastille} /> : null}
              {puce.libelle}
            </button>
          );
        })}
      </div>

      <p className="text-sm text-muted-foreground">
        {filtre === "actifs" ? `${libelleFiltre(filtre)} · ` : null}
        {libelleCompte(visibles.length)}
      </p>

      {visibles.length === 0 ? (
        <EtatVide>
          {lignes.length === 0
            ? "Aucun membre."
            : "Aucun membre ne correspond."}
        </EtatVide>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card surface">
          {visibles.map((ligne) => (
            <li key={ligne.id}>
              <Link
                href={`/membres/${ligne.id}`}
                className="flex min-h-12 items-center gap-3 px-3 py-2 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <Pastille pastille={ligne.pastille} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {nomAffiche(ligne.nom, ligne.prenom)}
                </span>
                <span className="shrink-0 text-right text-sm tabular-nums">
                  {ligne.montantDu}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
