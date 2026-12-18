"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { IconeEllipsis, IconeOnglet } from "@/components/app-shell/icone-nav";
import {
  estOngletActif,
  repartirOnglets,
  type Onglet,
} from "@/components/app-shell/onglets";
import { cn } from "@/lib/utils";

function LienOnglet({
  onglet,
  actif,
}: {
  onglet: Onglet;
  actif: boolean;
}) {
  return (
    <Link
      href={onglet.href}
      aria-current={actif ? "page" : undefined}
      className={cn(
        "relative flex h-full min-h-12 w-full flex-col items-center justify-center gap-1 px-1 text-center text-[11px] leading-tight font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        actif ? "text-primary" : "text-muted-foreground",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-3 top-0 h-1 rounded-full",
          actif ? "bg-brand" : "bg-transparent",
        )}
      />
      <IconeOnglet cle={onglet.cle} className="size-5 shrink-0" />
      <span className="line-clamp-2 max-w-full">{onglet.libelle}</span>
    </Link>
  );
}

export function BottomNav({ onglets }: { onglets: Onglet[] }) {
  const pathname = usePathname() || "/";
  const { visibles, surplus } = repartirOnglets(onglets);
  const plusActif = surplus.some((onglet) =>
    estOngletActif(pathname, onglet.href),
  );
  const [menuOuvert, setMenuOuvert] = useState(false);

  useEffect(() => {
    setMenuOuvert(false);
  }, [pathname]);

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgb(35_17_17_/_0.06)]"
    >
      <ul className="mx-auto flex h-16 w-full max-w-3xl">
        {visibles.map((onglet) => (
          <li key={onglet.href} className="min-w-0 flex-1">
            <LienOnglet
              onglet={onglet}
              actif={estOngletActif(pathname, onglet.href)}
            />
          </li>
        ))}
        {surplus.length > 0 ? (
          <li className="relative min-w-0 flex-1">
            <details
              className="group h-full"
              open={menuOuvert}
              onToggle={(event) => {
                setMenuOuvert(event.currentTarget.open);
              }}
            >
              <summary
                className={cn(
                  "flex h-full min-h-12 w-full cursor-pointer list-none flex-col items-center justify-center gap-1 px-1 text-center text-[11px] leading-tight font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden",
                  plusActif ? "text-primary" : "text-muted-foreground",
                )}
              >
                <IconeEllipsis className="size-5 shrink-0" />
                <span>Plus</span>
              </summary>
              <div className="absolute right-2 bottom-full mb-2 w-64 overflow-hidden rounded-xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10">
                {surplus.map((onglet) => {
                  const actif = estOngletActif(pathname, onglet.href);
                  return (
                    <Link
                      key={onglet.href}
                      href={onglet.href}
                      aria-current={actif ? "page" : undefined}
                      onClick={() => setMenuOuvert(false)}
                      className="flex min-h-12 items-center gap-2 rounded-lg px-3 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <IconeOnglet cle={onglet.cle} className="size-4 shrink-0" />
                      {onglet.libelle}
                    </Link>
                  );
                })}
              </div>
            </details>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
