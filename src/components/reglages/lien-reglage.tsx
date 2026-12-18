import Link from "next/link";

import { IconeChevron } from "@/components/app-shell/icone-nav";

export function LienReglage({
  href,
  libelle,
  description,
}: {
  href: string;
  libelle: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-3 surface touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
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
