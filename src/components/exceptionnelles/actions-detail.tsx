"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import {
  ajouter,
  cloturer,
  retirer,
} from "@/app/(espace)/exceptionnelles/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { correspondRecherche } from "@/lib/membres/liste";
import type { MembreChoix } from "@/server/exceptionnelles";

export function BoutonCloture({ cotisationId }: { cotisationId: string }) {
  const router = useRouter();
  const [confirme, setConfirme] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function valider() {
    if (enCours) return;
    setEnCours(true);
    setMessage(null);
    try {
      const resultat = await cloturer({ cotisationId });
      if (!resultat.ok) {
        setMessage(resultat.message ?? "La clôture n'a pas abouti.");
        setEnCours(false);
        return;
      }
      setConfirme(false);
      router.refresh();
    } catch {
      setMessage("La clôture n'a pas abouti. Réessayez.");
      setEnCours(false);
    }
  }

  if (!confirme) {
    return (
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => setConfirme(true)}
      >
        Clôturer
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-card p-4 surface">
      <p className="text-sm">
        Plus aucun encaissement ne sera possible. La cotisation reste
        consultable.
      </p>
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
      <Button type="button" size="lg" className="w-full" disabled={enCours} onClick={() => void valider()}>
        {enCours ? "Clôture…" : "Confirmer la clôture"}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled={enCours}
        onClick={() => setConfirme(false)}
      >
        Annuler
      </Button>
    </div>
  );
}

export function BoutonRetirer({
  cotisationId,
  membreId,
}: {
  cotisationId: string;
  membreId: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function valider() {
    if (enCours) return;
    setEnCours(true);
    setMessage(null);
    try {
      const resultat = await retirer({ cotisationId, membreId });
      if (!resultat.ok) {
        setMessage(resultat.message ?? "Le retrait n'a pas abouti.");
        setEnCours(false);
        return;
      }
      router.refresh();
    } catch {
      setMessage("Le retrait n'a pas abouti. Réessayez.");
      setEnCours(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={enCours}
        onClick={() => void valider()}
      >
        {enCours ? "Retrait…" : "Retirer"}
      </Button>
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function AjoutParticipant({
  cotisationId,
  candidats,
}: {
  cotisationId: string;
  candidats: MembreChoix[];
}) {
  const router = useRouter();
  const [recherche, setRecherche] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);
  const afficherTous = candidats.length <= 20;
  const resultats = useMemo(() => {
    if (!afficherTous && recherche.trim().length < 2) return [];
    return candidats
      .filter((membre) => correspondRecherche(membre, recherche))
      .slice(0, 20);
  }, [afficherTous, candidats, recherche]);

  async function inscrire(membreId: string) {
    if (enCours) return;
    setEnCours(membreId);
    setMessage(null);
    try {
      const resultat = await ajouter({ cotisationId, membreId });
      if (!resultat.ok) {
        setMessage(resultat.message ?? "L'ajout n'a pas abouti.");
        setEnCours(null);
        return;
      }
      setRecherche("");
      router.refresh();
    } catch {
      setMessage("L'ajout n'a pas abouti. Réessayez.");
      setEnCours(null);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">Ajouter un participant</h2>
      {candidats.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Tous les membres actifs sont déjà inscrits.
        </p>
      ) : (
        <>
          <Input
            type="search"
            autoComplete="off"
            placeholder="Nom, prénom ou numéro"
            aria-label="Rechercher un membre à ajouter"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
          />
          {!afficherTous && recherche.trim().length < 2 ? (
            <p className="text-sm text-muted-foreground">
              Saisissez au moins 2 lettres.
            </p>
          ) : resultats.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun membre ne correspond.
            </p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card surface">
              {resultats.map((membre) => (
                <li key={membre.id} className="flex flex-col gap-2 px-3 py-3">
                  <p className="font-medium">{membre.nomAffiche}</p>
                  <p className="text-sm text-muted-foreground">
                    {membre.telephoneAffiche}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={enCours !== null}
                    onClick={() => void inscrire(membre.id)}
                  >
                    {enCours === membre.id ? "Ajout…" : "Ajouter"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </section>
  );
}
