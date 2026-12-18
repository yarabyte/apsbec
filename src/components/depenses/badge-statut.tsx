import type { StatutDepense } from "@/lib/caisse/calcul";
import { LIBELLES_STATUT } from "@/lib/depenses/textes";
import { cn } from "@/lib/utils";

const CLASSES: Record<StatutDepense, string> = {
  A_VALIDER: "bg-warning text-warning-foreground",
  VALIDEE: "bg-primary text-primary-foreground",
  REJETEE: "bg-destructive/10 text-destructive",
};

export function BadgeStatut({ statut }: { statut: StatutDepense }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        CLASSES[statut],
      )}
    >
      {LIBELLES_STATUT[statut]}
    </span>
  );
}
