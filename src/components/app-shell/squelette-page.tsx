import { Skeleton } from "@/components/ui/skeleton";

export function SquelettePage() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-live="polite">
      <p className="sr-only">Chargement…</p>
      <Skeleton className="h-36 w-full rounded-2xl bg-white" />
      <Skeleton className="h-14 w-full rounded-2xl bg-white" />
      <Skeleton className="h-14 w-full rounded-2xl bg-white" />
      <Skeleton className="h-14 w-full rounded-2xl bg-white" />
    </div>
  );
}
