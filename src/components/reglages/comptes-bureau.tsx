"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { modifierRoleAction } from "@/app/(espace)/reglages/actions";
import { MessageFormulaire } from "@/components/reglages/champ";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EtatVide } from "@/components/ui/etat-vide";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { correspondRecherche } from "@/lib/membres/liste";
import {
  LIBELLES_ROLE,
  ROLES_GERABLES,
  type RoleGerable,
} from "@/lib/reglages/roles";
import type { CandidatRole } from "@/lib/reglages/types";

type Demande = {
  membreId: string;
  role: RoleGerable;
  attribuer: boolean;
  texte: string;
};

export function ComptesBureau({
  candidats,
  nombreAdmins,
}: {
  candidats: CandidatRole[];
  nombreAdmins: number;
}) {
  const router = useRouter();
  const [recherche, setRecherche] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [demande, setDemande] = useState<Demande | null>(null);

  const bureau = useMemo(
    () => candidats.filter((candidat) => candidat.roles.length > 0),
    [candidats],
  );
  const terme = recherche.trim();
  const trouves = useMemo(() => {
    if (terme.length < 2) return [];
    return candidats.filter((candidat) => correspondRecherche(candidat, terme));
  }, [candidats, terme]);
  const visibles = trouves.slice(0, 20);

  function demander(
    candidat: CandidatRole,
    role: RoleGerable,
    attribuer: boolean,
  ) {
    const verbe = attribuer ? "Attribuer" : "Retirer";
    setDemande({
      membreId: candidat.id,
      role,
      attribuer,
      texte: `${verbe} le rôle ${LIBELLES_ROLE[role]} de ${candidat.nomAffiche} ?`,
    });
    setMessage(null);
  }

  async function confirmer() {
    if (!demande) return;
    setEnCours(true);
    const resultat = await modifierRoleAction({
      membreId: demande.membreId,
      role: demande.role,
      attribuer: demande.attribuer,
    });
    setEnCours(false);
    setDemande(null);
    if (!resultat.ok) {
      setMessage(resultat.message ?? "Le rôle n'a pas pu être modifié.");
      return;
    }
    setMessage(resultat.message);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Bureau actuel</h3>
        {bureau.length === 0 ? (
          <EtatVide>Aucun compte du bureau.</EtatVide>
        ) : (
          <ul className="flex flex-col gap-3">
            {bureau.map((candidat) => (
              <Carte
                key={candidat.id}
                candidat={candidat}
                nombreAdmins={nombreAdmins}
                onDemander={demander}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Attribuer un rôle</h3>
        <Input
          type="search"
          autoComplete="off"
          placeholder="Nom, prénom ou numéro"
          aria-label="Rechercher un membre"
          className="h-14"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
        />
        {terme.length < 2 ? (
          <p className="text-sm text-muted-foreground">
            Saisissez au moins 2 lettres.
          </p>
        ) : visibles.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun membre.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {visibles.map((candidat) => (
              <Carte
                key={`recherche-${candidat.id}`}
                candidat={candidat}
                nombreAdmins={nombreAdmins}
                onDemander={demander}
              />
            ))}
          </ul>
        )}
        {trouves.length > visibles.length ? (
          <p className="text-sm text-muted-foreground">Affinez la recherche.</p>
        ) : null}
      </div>

      {demande ? (
        <div className="flex flex-col gap-3 rounded-xl bg-secondary/50 p-4">
          <p className="text-sm leading-relaxed">{demande.texte}</p>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={enCours}
            onClick={() => void confirmer()}
          >
            {enCours ? "Enregistrement…" : "Confirmer"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            disabled={enCours}
            onClick={() => setDemande(null)}
          >
            Annuler
          </Button>
        </div>
      ) : null}

      <MessageFormulaire message={message} />
    </div>
  );
}

function Carte({
  candidat,
  nombreAdmins,
  onDemander,
}: {
  candidat: CandidatRole;
  nombreAdmins: number;
  onDemander: (
    candidat: CandidatRole,
    role: RoleGerable,
    attribuer: boolean,
  ) => void;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-xl bg-secondary/40 p-4">
      <div>
        <p className="text-sm font-semibold">{candidat.nomAffiche}</p>
        <p className="text-sm tabular-nums text-muted-foreground">
          {candidat.telephoneAffiche}
        </p>
        {candidat.roles.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {candidat.roles.map((role) => (
              <Badge key={role} className="h-6">
                {LIBELLES_ROLE[role]}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
      <div
        className="grid grid-cols-2 gap-2"
        role="group"
        aria-label={`Rôles de ${candidat.nomAffiche}`}
      >
        {ROLES_GERABLES.map((role) => {
          const possede = candidat.roles.includes(role);
          const dernier = role === "ADMIN" && possede && nombreAdmins <= 1;
          return (
            <button
              key={role}
              type="button"
              disabled={dernier}
              aria-pressed={possede}
              onClick={() => onDemander(candidat, role, !possede)}
              className={cn(
                "inline-flex min-h-12 items-center justify-center rounded-xl border px-2 text-sm font-semibold touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                possede
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground",
              )}
            >
              {dernier ? "Dernier admin" : LIBELLES_ROLE[role]}
            </button>
          );
        })}
      </div>
    </li>
  );
}
