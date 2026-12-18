import Check from "lucide-react/icons/check";
import Info from "lucide-react/icons/info";
import X from "lucide-react/icons/x";
import type { ComponentType, SVGProps } from "react";

import type { Pastille as PastilleEtat } from "@/lib/ledger/types";
import { PASTILLES } from "@/lib/membres/liste";
import { cn } from "@/lib/utils";

type IconePastilleSvg = ComponentType<
  SVGProps<SVGSVGElement> & { strokeWidth?: number | string }
>;

const ICONES: Record<
  PastilleEtat,
  {
    Icone: IconePastilleSvg;
    fond: string;
  }
> = {
  A_JOUR: {
    Icone: Check,
    fond: "bg-primary text-primary-foreground",
  },
  ALERTE: {
    Icone: Info,
    fond: "bg-warning text-warning-foreground",
  },
  RETARD: {
    Icone: X,
    fond: "bg-destructive text-primary-foreground",
  },
};

export function Pastille({
  pastille,
  taille = "md",
  className,
  avecLibelle = false,
}: {
  pastille: PastilleEtat;
  taille?: "sm" | "md" | "lg";
  className?: string;
  avecLibelle?: boolean;
}) {
  const info = PASTILLES[pastille];
  const { Icone, fond } = ICONES[pastille];
  const dimensions =
    taille === "lg"
      ? "size-24"
      : taille === "sm"
        ? "size-8"
        : "size-10";
  const icone =
    taille === "lg" ? "size-12" : taille === "sm" ? "size-4" : "size-5";

  const pastilleVisuelle = (
    <span
      role={avecLibelle ? "presentation" : "img"}
      aria-hidden={avecLibelle ? true : undefined}
      aria-label={avecLibelle ? undefined : info.libelle}
      title={avecLibelle ? undefined : info.libelle}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        dimensions,
        fond,
        !avecLibelle && className,
      )}
    >
      <Icone aria-hidden className={icone} strokeWidth={1.75} />
    </span>
  );

  if (!avecLibelle) {
    return pastilleVisuelle;
  }

  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      role="img"
      aria-label={info.libelle}
    >
      {pastilleVisuelle}
      <span className="text-sm font-medium">{info.libelle}</span>
    </span>
  );
}

export function IconePastille({
  pastille,
  className,
}: {
  pastille: PastilleEtat;
  className?: string;
}) {
  const { Icone } = ICONES[pastille];
  return <Icone aria-hidden className={cn("size-4", className)} strokeWidth={1.75} />;
}
