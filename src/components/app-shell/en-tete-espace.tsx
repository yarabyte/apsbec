import { deconnecter } from "@/app/(espace)/actions";
import { AppHeader } from "@/components/app-shell/app-header";
import { IconeLogout } from "@/components/app-shell/icone-nav";
import { titreDePage, type Onglet } from "@/components/app-shell/onglets";

export function EnTeteEspace({
  onglets,
  pathname,
  nomConnecte,
}: {
  onglets: Onglet[];
  pathname: string;
  nomConnecte: string;
}) {
  return (
    <AppHeader
      titre={titreDePage(pathname, onglets)}
      nomConnecte={nomConnecte}
      action={
        <form action={deconnecter}>
          <button
            type="submit"
            aria-label="Se déconnecter"
            className="inline-flex size-12 items-center justify-center rounded-xl text-accent-foreground touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <IconeLogout className="size-5" />
          </button>
        </form>
      }
    />
  );
}
