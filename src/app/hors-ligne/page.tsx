import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Hors ligne",
};

export default function PageHorsLigne() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col bg-background">
      <header className="bg-accent px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-14 text-accent-foreground">
        <p className="text-xs font-medium tracking-wide uppercase">
          Association sportive
        </p>
        <p className="text-lg font-semibold">APSBEC</p>
      </header>
      <div className="-mt-8 px-4">
        <div className="surface flex flex-col gap-4 p-5">
          <h1 className="text-2xl font-semibold tracking-tight">
            Vous êtes hors ligne
          </h1>
          <p className="text-base leading-relaxed">
            La connexion est indisponible. Les informations des membres ne sont
            pas enregistrées sur cet appareil.
          </p>
          <Link
            href="/connexion"
            className="inline-flex h-14 w-full items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground shadow-sm touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Réessayer
          </Link>
        </div>
      </div>
    </main>
  );
}
