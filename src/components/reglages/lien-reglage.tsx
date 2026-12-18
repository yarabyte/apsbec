import Link from "next/link";
import type { ReactNode } from "react";

import { IconeChevron } from "@/components/app-shell/icone-nav";

export function LienReglage({
  href,
  libelle,
  description,
  icone,
}: {
  href: string;
  libelle: string;
  description: string;
  icone: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-3 surface touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold leading-tight">
          {libelle}
        </span>
        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
          {description}
        </span>
      </span>
      <IconeChevron className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
