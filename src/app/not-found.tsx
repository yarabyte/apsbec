import Link from "next/link";

const lien =
  "inline-flex h-14 w-full items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground shadow-sm touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function PageIntrouvable() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-4 bg-background px-4">
      <h1 className="text-2xl font-semibold tracking-tight">Page introuvable</h1>
      <p className="text-base leading-relaxed text-muted-foreground">
        Cette adresse ne correspond à aucun écran.
      </p>
      <Link href="/connexion" className={lien}>
        Aller à la connexion
      </Link>
    </main>
  );
}
