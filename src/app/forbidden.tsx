import Link from "next/link";

export default function PageInterdite() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-4 px-4">
      <h1 className="text-xl font-semibold">Accès refusé</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Vous n&apos;avez pas le droit d&apos;ouvrir cette page.
      </p>
      <Link
        href="/"
        className="inline-flex h-14 w-full items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground shadow-sm touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Retour
      </Link>
    </main>
  );
}
