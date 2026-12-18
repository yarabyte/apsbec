"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatFCFA, formatMontant } from "@/lib/money";
import { cn } from "@/lib/utils";

const RAPIDES = [2_000, 5_000, 10_000] as const;
const TOUCHES = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const MAX_CHIFFRES = 8;

function nettoyer(valeur: string): string {
  return valeur.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_CHIFFRES);
}

export function PaveMontant({
  id,
  valeur,
  onChange,
  erreur,
}: {
  id: string;
  valeur: string;
  onChange: (chiffres: string) => void;
  erreur?: string;
}) {
  const montant = valeur === "" ? 0 : Number(valeur);

  function ajouter(chiffre: string) {
    onChange(nettoyer(`${valeur}${chiffre}`));
  }

  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor={id}>Montant</Label>
      <p className="text-3xl font-semibold tabular-nums" aria-hidden>
        {formatFCFA(montant)}
      </p>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        pattern="[0-9]*"
        enterKeyHint="done"
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `${id}-erreur` : undefined}
        value={valeur}
        onChange={(event) => onChange(nettoyer(event.target.value))}
        className="text-2xl tabular-nums"
      />
      {erreur ? (
        <p id={`${id}-erreur`} className="text-sm text-destructive">
          {erreur}
        </p>
      ) : null}
      <div className="grid grid-cols-3 gap-2">
        {RAPIDES.map((rapide) => {
          const actif = montant === rapide;
          return (
            <button
              key={rapide}
              type="button"
              aria-pressed={actif}
              onClick={() => onChange(String(rapide))}
              className={cn(
                "inline-flex h-12 items-center justify-center rounded-full px-2 text-sm font-medium tabular-nums touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                actif
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground",
              )}
            >
              {formatMontant(rapide)}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-2" aria-label="Pavé numérique">
        {TOUCHES.map((touche) => (
          <button
            key={touche}
            type="button"
            onClick={() => ajouter(touche)}
            className="inline-flex h-12 items-center justify-center rounded-md bg-muted text-lg font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {touche}
          </button>
        ))}
        <span aria-hidden />
        <button
          type="button"
          onClick={() => ajouter("0")}
          className="inline-flex h-12 items-center justify-center rounded-md bg-muted text-lg font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          0
        </button>
        <button
          type="button"
          aria-label="Effacer le dernier chiffre"
          onClick={() => onChange(valeur.slice(0, -1))}
          className="inline-flex h-12 items-center justify-center rounded-md bg-muted text-lg font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ⌫
        </button>
      </div>
    </div>
  );
}
