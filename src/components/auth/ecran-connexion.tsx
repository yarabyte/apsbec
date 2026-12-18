import Image from "next/image";
import type { ReactNode } from "react";

export function EcranConnexion({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col">
        <header className="relative overflow-hidden bg-primary px-5 pt-[max(1.75rem,env(safe-area-inset-top))] pb-20 text-primary-foreground">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-brand/30"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-16 -left-16 size-36 rounded-full bg-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-14 h-1 bg-warning"
          />
          <div className="relative flex flex-col items-center text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-white shadow-lg">
              <Image
                src="/logo.svg"
                alt=""
                width={48}
                height={48}
                priority
                unoptimized
                className="size-12"
              />
            </span>
            <p className="mt-4 text-2xl font-semibold tracking-tight">APSBEC</p>
            <p className="mt-1 text-sm text-white/80">
              Association sportive · Cameroun
            </p>
          </div>
        </header>

        <div className="relative z-10 -mt-10 flex flex-1 flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="surface flex flex-col gap-5 p-5">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Connexion
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Entrez votre numéro WhatsApp et votre code PIN.
              </p>
            </div>
            {children}
          </div>
          <p className="mt-6 px-2 text-center text-xs leading-5 text-muted-foreground">
            Espace réservé aux membres.
          </p>
        </div>
      </div>
    </div>
  );
}
