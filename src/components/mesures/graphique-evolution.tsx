import { formatDate } from "@/lib/dates";
import { construirePointsGraphique } from "@/lib/mesures/graphique";

export function GraphiqueEvolution({
  points,
  unite,
}: {
  points: { date: Date; valeur: number }[];
  unite: string;
}) {
  const echelle = construirePointsGraphique(points);
  if (!echelle) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Aucune mesure pour tracer la courbe.
      </p>
    );
  }

  const { largeur, hauteur, margeGauche, margeHaut, margeBas, minY, maxY, ligne, points: coords } =
    echelle;
  const zoneY = hauteur - margeHaut - margeBas;
  const yMax = margeHaut;
  const yMin = margeHaut + zoneY;
  const premiere = coords[0]!;
  const derniere = coords[coords.length - 1]!;

  return (
    <figure className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${largeur} ${hauteur}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Évolution en ${unite}`}
      >
        <line
          x1={margeGauche}
          y1={yMax}
          x2={margeGauche}
          y2={yMin}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
        <line
          x1={margeGauche}
          y1={yMin}
          x2={largeur - 12}
          y2={yMin}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
        <text
          x={4}
          y={yMax + 4}
          className="fill-muted-foreground text-[10px]"
        >
          {formaterAxe(maxY, unite)}
        </text>
        <text
          x={4}
          y={yMin}
          className="fill-muted-foreground text-[10px]"
        >
          {formaterAxe(minY, unite)}
        </text>
        <path
          d={ligne}
          fill="none"
          stroke="#279F14"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((point) => (
          <circle
            key={`${point.date.toISOString()}-${point.valeur}`}
            cx={point.x}
            cy={point.y}
            r={4}
            fill="#279F14"
            stroke="#fff"
            strokeWidth={1.5}
          />
        ))}
        <text
          x={premiere.x}
          y={hauteur - 8}
          textAnchor={coords.length === 1 ? "middle" : "start"}
          className="fill-muted-foreground text-[10px]"
        >
          {formatDate(premiere.date).slice(0, 5)}
        </text>
        {coords.length > 1 ? (
          <text
            x={derniere.x}
            y={hauteur - 8}
            textAnchor="end"
            className="fill-muted-foreground text-[10px]"
          >
            {formatDate(derniere.date).slice(0, 5)}
          </text>
        ) : null}
      </svg>
    </figure>
  );
}

function formaterAxe(valeur: number, unite: string): string {
  const arrondi =
    unite === "kg"
      ? valeur.toFixed(1).replace(".", ",")
      : Math.round(valeur).toString();
  return arrondi;
}
