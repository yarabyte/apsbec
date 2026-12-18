import type { CelluleGrille, StatutMois } from "@/lib/ledger/types";
import { moisCourt } from "@/lib/membres/mois";
import { libelleStatutMois } from "@/lib/membres/textes";
import { formatFCFA } from "@/lib/money";
import { cn } from "@/lib/utils";

const CLASSES: Record<StatutMois, string> = {
  PAYE: "bg-primary text-primary-foreground",
  PARTIEL: "bg-warning text-warning-foreground",
  DU: "bg-secondary text-foreground",
  EN_RETARD: "bg-destructive text-primary-foreground",
  SUSPENDU: "bg-muted text-muted-foreground",
  FUTUR: "border border-border bg-card text-muted-foreground",
  HORS_ADHESION:
    "border border-dashed border-border bg-transparent text-muted-foreground/70",
};

const LEGENDE: { libelle: string; point: string }[] = [
  { libelle: "Payé", point: "bg-primary" },
  { libelle: "Partiel", point: "bg-warning" },
  { libelle: "Dû", point: "bg-secondary ring-1 ring-border" },
  { libelle: "Retard", point: "bg-destructive" },
  { libelle: "Suspendu", point: "bg-muted ring-1 ring-border" },
  { libelle: "À venir", point: "bg-card ring-1 ring-border" },
];

export function GrilleMois({
  annee,
  grille,
}: {
  annee: number;
  grille: CelluleGrille[];
}) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="titre-grille">
      <div className="flex items-end justify-between gap-3">
        <h2 id="titre-grille" className="text-base font-semibold">
          Année {annee}
        </h2>
        <p className="text-xs text-muted-foreground">12 mois</p>
      </div>

      <ol className="grid grid-cols-4 gap-2">
        {grille.map((cellule) => {
          const montant =
            cellule.statut === "HORS_ADHESION" || cellule.statut === "SUSPENDU"
              ? "—"
              : formatFCFA(cellule.montantPaye);
          const libelle = `${moisCourt(cellule.mois)} ${cellule.annee}, ${libelleStatutMois(cellule.statut)}, ${montant}`;

          return (
            <li
              key={cellule.mois}
              aria-label={libelle}
              title={libelle}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-center",
                CLASSES[cellule.statut],
              )}
            >
              <span className="text-xs font-semibold tracking-wide uppercase">
                {moisCourt(cellule.mois)}
              </span>
              <span className="text-[11px] leading-none tabular-nums opacity-90">
                {montant}
              </span>
            </li>
          );
        })}
      </ol>

      <ul className="flex flex-wrap gap-x-3 gap-y-2" aria-label="Légende">
        {LEGENDE.map((item) => (
          <li key={item.libelle} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full", item.point)}
            />
            <span className="text-xs text-muted-foreground">{item.libelle}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
