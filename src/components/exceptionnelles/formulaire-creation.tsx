"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { creer } from "@/app/(espace)/exceptionnelles/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  LIBELLES_TYPE,
  TYPES_EXCEPTIONNELLE,
  type TypeExceptionnelle,
} from "@/lib/exceptionnelles/calcul";
import { lireMontantSaisi } from "@/lib/exceptionnelles/montant";
import type { schemaCreation } from "@/lib/exceptionnelles/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";
import { correspondRecherche } from "@/lib/membres/liste";
import type { MembreChoix } from "@/server/exceptionnelles";
import { cn } from "@/lib/utils";

type Valeurs = z.infer<typeof schemaCreation>;

const AIDES: Record<TypeExceptionnelle, string> = {
  FIXE_TOUS: "Tous les membres actifs du jour seront inscrits.",
  FIXE_CHOISIS: "Cochez les membres concernés.",
  LIBRE: "Chaque participant verse le montant de son choix.",
};

export function FormulaireCreation({ membres }: { membres: MembreChoix[] }) {
  const router = useRouter();
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/exceptionnelles/schema").then((module) => module.schemaCreation),
    ),
    defaultValues: {
      titre: "",
      type: "FIXE_TOUS",
      montant: null,
      objectif: null,
      dateLimite: "",
      membreIds: [],
    },
    mode: "onSubmit",
  });
  const [montantTexte, setMontantTexte] = useState("");
  const [objectifTexte, setObjectifTexte] = useState("");
  const [recherche, setRecherche] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const verrou = useRef(false);

  const type = form.watch("type");
  const membreIds = form.watch("membreIds");
  const coches = useMemo(() => new Set(membreIds), [membreIds]);
  const visibles = useMemo(() => {
    if (recherche.trim().length < 2) return membres;
    return membres.filter((membre) => correspondRecherche(membre, recherche));
  }, [membres, recherche]);
  const tousCoches =
    membres.length > 0 && membres.every((membre) => coches.has(membre.id));
  const montantInvalide = Number.isNaN(lireMontantSaisi(montantTexte));
  const objectifInvalide = Number.isNaN(lireMontantSaisi(objectifTexte));

  function choisirType(suivant: TypeExceptionnelle) {
    form.setValue("type", suivant);
    setMessage(null);
    if (suivant === "LIBRE") {
      setMontantTexte("");
      form.setValue("montant", null);
    } else {
      setObjectifTexte("");
      form.setValue("objectif", null);
    }
  }

  function changerMontant(texte: string) {
    setMontantTexte(texte);
    const lu = lireMontantSaisi(texte);
    form.setValue("montant", lu !== null && Number.isNaN(lu) ? null : lu);
    form.clearErrors("montant");
  }

  function changerObjectif(texte: string) {
    setObjectifTexte(texte);
    const lu = lireMontantSaisi(texte);
    form.setValue("objectif", lu !== null && Number.isNaN(lu) ? null : lu);
    form.clearErrors("objectif");
  }

  function basculer(id: string, coche: boolean) {
    const actuels = new Set(form.getValues("membreIds"));
    if (coche) actuels.add(id);
    else actuels.delete(id);
    form.setValue("membreIds", [...actuels]);
    form.clearErrors("membreIds");
  }

  function toutCocher() {
    form.setValue(
      "membreIds",
      tousCoches ? [] : membres.map((membre) => membre.id),
    );
    form.clearErrors("membreIds");
  }

  async function envoyer(valeurs: Valeurs) {
    if (verrou.current) return;
    verrou.current = true;
    setEnCours(true);
    setMessage(null);
    try {
      const resultat = await creer({
        ...valeurs,
        montant: valeurs.type === "LIBRE" ? null : valeurs.montant,
        objectif: valeurs.type === "LIBRE" ? valeurs.objectif : null,
        membreIds: valeurs.type === "FIXE_CHOISIS" ? valeurs.membreIds : [],
      });
      if (!resultat.ok) {
        if (resultat.champs) {
          for (const [champ, texte] of Object.entries(resultat.champs)) {
            form.setError(champ as keyof Valeurs, { message: texte });
          }
        }
        setMessage(
          resultat.message ??
            (resultat.champs ? null : "La création n'a pas abouti."),
        );
        verrou.current = false;
        setEnCours(false);
        return;
      }
      router.push(`/exceptionnelles/${resultat.id}`);
      router.refresh();
    } catch {
      setMessage("La création n'a pas abouti. Réessayez.");
      verrou.current = false;
      setEnCours(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        if (type !== "LIBRE" && montantInvalide) {
          event.preventDefault();
          form.setError("montant", { message: "Indiquez un montant entier." });
          return;
        }
        if (type === "LIBRE" && objectifInvalide) {
          event.preventDefault();
          form.setError("objectif", { message: "Indiquez un montant entier." });
          return;
        }
        void form.handleSubmit(envoyer)(event);
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="titre">Titre</Label>
        <Input
          id="titre"
          maxLength={120}
          autoComplete="off"
          aria-invalid={form.formState.errors.titre ? true : undefined}
          {...form.register("titre")}
        />
        {form.formState.errors.titre ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.titre.message}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Type</legend>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Type">
          {TYPES_EXCEPTIONNELLE.map((valeur) => {
            const actif = type === valeur;
            return (
              <button
                key={valeur}
                type="button"
                role="radio"
                aria-checked={actif}
                onClick={() => choisirType(valeur)}
                className={cn(
                  "inline-flex min-h-12 items-center rounded-md px-3 text-left text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  actif
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {LIBELLES_TYPE[valeur]}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground">{AIDES[type]}</p>
      </fieldset>

      {type !== "LIBRE" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="montant-fixe">Montant par personne</Label>
          <Input
            id="montant-fixe"
            inputMode="numeric"
            autoComplete="off"
            value={montantTexte}
            aria-invalid={
              montantInvalide || form.formState.errors.montant ? true : undefined
            }
            onChange={(event) => changerMontant(event.target.value)}
          />
          {montantInvalide ? (
            <p className="text-sm text-destructive">Indiquez un montant entier.</p>
          ) : form.formState.errors.montant ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.montant.message}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor="objectif">Objectif de collecte</Label>
          <Input
            id="objectif"
            inputMode="numeric"
            autoComplete="off"
            value={objectifTexte}
            aria-invalid={
              objectifInvalide || form.formState.errors.objectif
                ? true
                : undefined
            }
            onChange={(event) => changerObjectif(event.target.value)}
          />
          {objectifInvalide ? (
            <p className="text-sm text-destructive">Indiquez un montant entier.</p>
          ) : form.formState.errors.objectif ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.objectif.message}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Facultatif.</p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="date-limite">Date limite</Label>
        <Input
          id="date-limite"
          type="date"
          aria-invalid={form.formState.errors.dateLimite ? true : undefined}
          {...form.register("dateLimite")}
        />
        {form.formState.errors.dateLimite ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.dateLimite.message}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Facultative.</p>
        )}
      </div>

      {type === "FIXE_CHOISIS" ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-medium">Membres</legend>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {membreIds.length === 0
                ? "Aucun membre coché"
                : membreIds.length === 1
                  ? "1 membre coché"
                  : `${membreIds.length} membres cochés`}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={toutCocher}
              disabled={membres.length === 0}
            >
              {tousCoches ? "Tout décocher" : "Tout cocher"}
            </Button>
          </div>
          <Input
            type="search"
            autoComplete="off"
            placeholder="Nom, prénom ou numéro"
            aria-label="Rechercher un membre"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
          />
          {membres.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun membre actif.</p>
          ) : visibles.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun membre ne correspond.
            </p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card surface">
              {visibles.map((membre) => {
                const coche = coches.has(membre.id);
                return (
                  <li key={membre.id}>
                    <label className="flex min-h-12 items-center gap-3 px-3 py-2 touch-manipulation">
                      <Checkbox
                        checked={coche}
                        onCheckedChange={(valeur) =>
                          basculer(membre.id, valeur === true)
                        }
                        aria-label={membre.nomAffiche}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {membre.nomAffiche}
                        </span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {membre.telephoneAffiche}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          {form.formState.errors.membreIds ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.membreIds.message}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={enCours}>
        {enCours ? "Création…" : "Créer la cotisation"}
      </Button>
    </form>
  );
}
