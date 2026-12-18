export const classeChamp =
  "h-14 w-full min-w-0 appearance-none rounded-xl border border-input bg-secondary/70 px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

export const classeZone =
  "min-h-28 w-full rounded-xl border border-input bg-secondary/70 px-3 py-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

export function MessageFormulaire({ message }: { message: string | null }) {
  if (!message) return null;
  const erreur =
    /introuvable|existe déjà|pas pu|n'a pas abouti|administrateur/i.test(
      message,
    );
  return (
    <p
      role={erreur ? "alert" : "status"}
      className={
        erreur
          ? "rounded-xl bg-destructive/10 px-3 py-3 text-sm font-medium text-destructive"
          : "rounded-xl bg-secondary/70 px-3 py-3 text-sm"
      }
    >
      {message}
    </p>
  );
}
