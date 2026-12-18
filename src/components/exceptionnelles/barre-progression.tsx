import { largeurBarre } from "@/lib/exceptionnelles/calcul";

export function BarreProgression({ pourcent }: { pourcent: number }) {
  const largeur = largeurBarre(pourcent);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={largeur}
      aria-valuetext={`${pourcent} %`}
      className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full bg-primary"
        style={{ width: `${largeur}%` }}
      />
    </div>
  );
}
