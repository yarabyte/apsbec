import type { LigneParticipation } from "@/server/espace-membre";

function Carte({ ligne }: { ligne: LigneParticipation }) {
  return (
    <li className="flex flex-col gap-3 rounded-xl bg-card p-4 surface">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 font-medium break-words">{ligne.titre}</h3>
        {ligne.cloturee ? (
          <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs font-medium">
            Clôturée
          </span>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">{ligne.detail}</p>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-sm text-muted-foreground">Versé</dt>
          <dd className="text-sm font-medium tabular-nums">{ligne.verse}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Reste</dt>
          <dd className="text-sm font-medium tabular-nums">{ligne.reste}</dd>
        </div>
      </dl>
      <p className="text-sm font-medium">{ligne.statut}</p>
    </li>
  );
}

function Groupe({
  titre,
  lignes,
}: {
  titre: string;
  lignes: LigneParticipation[];
}) {
  if (lignes.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{titre}</h2>
      <ul className="flex flex-col gap-3">
        {lignes.map((ligne) => (
          <Carte key={ligne.id} ligne={ligne} />
        ))}
      </ul>
    </section>
  );
}

export function ListeParticipations({
  lignes,
}: {
  lignes: LigneParticipation[];
}) {
  if (lignes.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        Vous ne participez à aucune cotisation exceptionnelle.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Groupe titre="Ouvertes" lignes={lignes.filter((ligne) => !ligne.cloturee)} />
      <Groupe titre="Clôturées" lignes={lignes.filter((ligne) => ligne.cloturee)} />
    </div>
  );
}
