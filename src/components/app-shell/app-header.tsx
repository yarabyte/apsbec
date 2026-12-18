import Image from "next/image";
import type { ReactNode } from "react";

export function AppHeader({
  titre,
  action,
}: {
  titre: string;
  action?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 flex min-h-14 items-center gap-3 bg-accent px-4 pt-[env(safe-area-inset-top)] text-accent-foreground">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white">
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
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium tracking-wide uppercase">
          APSBEC
        </p>
        <h1 className="truncate text-base font-semibold">{titre}</h1>
      </div>
      {action}
    </header>
  );
}
