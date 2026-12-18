import Image from "next/image";
import type { ReactNode } from "react";

export function AppHeader({
  titre,
  nomConnecte,
  action,
}: {
  titre: string;
  nomConnecte: string;
  action?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 flex min-h-14 items-center gap-2 bg-accent px-3 pt-[env(safe-area-inset-top)] text-accent-foreground">
      <span className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-lg bg-white">
        <Image
          src="/logo.svg"
          alt=""
          width={28}
          height={28}
          priority
          unoptimized
          className="size-7"
        />
      </span>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[env(safe-area-inset-top)] flex flex-col items-center justify-center px-14">
        <p className="max-w-full truncate text-sm font-semibold leading-tight">
          {nomConnecte}
        </p>
        <p className="max-w-full truncate text-[11px] font-medium tracking-wide uppercase opacity-90">
          {titre}
        </p>
      </div>

      <div className="relative z-10 ml-auto flex size-12 shrink-0 items-center justify-center">
        {action}
      </div>
    </header>
  );
}
