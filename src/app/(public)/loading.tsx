import { Skeleton } from "@/components/ui/skeleton";

export default function ChargementPublic() {
  return (
    <div
      className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 bg-background px-4 py-8"
      aria-busy="true"
      aria-live="polite"
    >
      <p className="sr-only">Chargement…</p>
      <Skeleton className="h-16 w-full rounded-2xl bg-white" />
      <Skeleton className="h-80 w-full rounded-2xl bg-white" />
    </div>
  );
}
