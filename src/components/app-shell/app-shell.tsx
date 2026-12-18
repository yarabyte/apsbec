import type { ReactNode } from "react";

import { BottomNav } from "@/components/app-shell/bottom-nav";
import { EnTeteEspace } from "@/components/app-shell/en-tete-espace";
import type { Onglet } from "@/components/app-shell/onglets";
import { BandeauInstallation } from "@/components/pwa/bandeau-installation";

export function AppShell({
  onglets,
  pathname,
  nomConnecte,
  children,
}: {
  onglets: Onglet[];
  pathname: string;
  nomConnecte: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl min-w-0 flex-col overflow-x-clip bg-background text-foreground">
      <EnTeteEspace
        onglets={onglets}
        pathname={pathname}
        nomConnecte={nomConnecte}
      />
      <main className="w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <BandeauInstallation />
      <BottomNav onglets={onglets} pathname={pathname} />
    </div>
  );
}