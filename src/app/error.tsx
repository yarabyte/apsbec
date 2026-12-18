"use client";

export default function ErreurPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-4 bg-background px-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Une erreur est survenue
      </h1>
      <p className="text-base leading-relaxed text-muted-foreground">
        La page n&apos;a pas pu s&apos;afficher. Réessayez dans un instant.
      </p>
      <button
        type="button"
        className="inline-flex h-14 w-full items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground shadow-sm touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => reset()}
      >
        Réessayer
      </button>
    </main>
  );
}
