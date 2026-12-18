import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const champ =
  "h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function SelecteurMois({
  mois,
  options,
}: {
  mois: string;
  options: { valeur: string; libelle: string }[];
}) {
  return (
    <form action="/caisse" method="get" className="flex items-end gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Label htmlFor="mois-caisse">Mois</Label>
        <select id="mois-caisse" name="mois" defaultValue={mois} className={champ}>
          {options.map((option) => (
            <option key={option.valeur} value={option.valeur}>
              {option.libelle}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" variant="outline" className="shrink-0">
        Afficher
      </Button>
    </form>
  );
}
