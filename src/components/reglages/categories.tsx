"use client";

import Ban from "lucide-react/icons/ban";
import Check from "lucide-react/icons/check";
import Pencil from "lucide-react/icons/pencil";
import Power from "lucide-react/icons/power";
import Trash from "lucide-react/icons/trash";
import X from "lucide-react/icons/x";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import {
  ajouterCategorieAction,
  basculerCategorieAction,
  renommerCategorieAction,
  supprimerCategorieAction,
} from "@/app/(espace)/reglages/actions";
import { MessageFormulaire } from "@/components/reglages/champ";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notifierSucces } from "@/components/ui/notifier";
import { resolverZod } from "@/lib/forms/resolver-differe";
import type { schemaCategorie } from "@/lib/reglages/schema";
import type { CategorieVue } from "@/lib/reglages/types";
import { cn } from "@/lib/utils";

type Valeurs = z.infer<typeof schemaCategorie>;

type ModeLigne = "idle" | "edition" | "suppression";

export function CategoriesDepenses({
  categories,
}: {
  categories: CategorieVue[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);
  const [modes, setModes] = useState<Record<string, ModeLigne>>({});
  const [nomsEdition, setNomsEdition] = useState<Record<string, string>>({});
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/reglages/schema").then((module) => module.schemaCategorie),
    ),
    defaultValues: { nom: "" },
  });

  function modeDe(id: string): ModeLigne {
    return modes[id] ?? "idle";
  }

  function fixerMode(id: string, mode: ModeLigne) {
    setModes((actuel) => ({ ...actuel, [id]: mode }));
  }

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await ajouterCategorieAction(valeurs);
    if (!resultat.ok) {
      if (resultat.champs) {
        for (const [champ, texte] of Object.entries(resultat.champs)) {
          form.setError(champ as keyof Valeurs, { message: texte });
        }
      }
      setMessage(resultat.message ?? null);
      return;
    }
    form.reset({ nom: "" });
    setMessage(resultat.message);
    notifierSucces(resultat.message);
    router.refresh();
  }

  async function basculer(id: string, actif: boolean) {
    setEnCours(id);
    setMessage(null);
    const resultat = await basculerCategorieAction({ id, actif });
    setEnCours(null);
    if (!resultat.ok) {
      setMessage(resultat.message ?? "La catégorie n'a pas pu être modifiée.");
      return;
    }
    setMessage(resultat.message);
    notifierSucces(resultat.message);
    router.refresh();
  }

  async function enregistrerNom(id: string) {
    const nom = (nomsEdition[id] ?? "").trim();
    setEnCours(id);
    setMessage(null);
    const resultat = await renommerCategorieAction({ id, nom });
    setEnCours(null);
    if (!resultat.ok) {
      setMessage(resultat.message ?? "La catégorie n'a pas pu être renommée.");
      if (resultat.champs?.nom) {
        setMessage(resultat.champs.nom);
      }
      return;
    }
    fixerMode(id, "idle");
    setMessage(resultat.message);
    notifierSucces(resultat.message);
    router.refresh();
  }

  async function confirmerSuppression(id: string) {
    setEnCours(id);
    setMessage(null);
    const resultat = await supprimerCategorieAction({ id });
    setEnCours(null);
    if (!resultat.ok) {
      setMessage(resultat.message ?? "La catégorie n'a pas pu être supprimée.");
      fixerMode(id, "idle");
      return;
    }
    fixerMode(id, "idle");
    setMessage(resultat.message);
    notifierSucces(resultat.message);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {categories.map((categorie) => {
          const mode = modeDe(categorie.id);
          const occupe = enCours === categorie.id;

          if (mode === "edition") {
            return (
              <li
                key={categorie.id}
                className="flex min-h-14 items-center gap-2 rounded-xl border border-border bg-secondary/40 px-2 py-2"
              >
                <Input
                  value={nomsEdition[categorie.id] ?? categorie.nom}
                  onChange={(event) => {
                    setNomsEdition((actuel) => ({
                      ...actuel,
                      [categorie.id]: event.target.value,
                    }));
                  }}
                  aria-label={`Nouveau nom pour ${categorie.nom}`}
                  className="h-12 flex-1 bg-card"
                  disabled={occupe}
                  autoFocus
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void enregistrerNom(categorie.id);
                    }
                    if (event.key === "Escape") {
                      fixerMode(categorie.id, "idle");
                    }
                  }}
                />
                <BoutonIcone
                  ariaLabel="Enregistrer"
                  disabled={occupe}
                  onClick={() => void enregistrerNom(categorie.id)}
                >
                  <Check className="size-5" />
                </BoutonIcone>
                <BoutonIcone
                  ariaLabel="Annuler"
                  disabled={occupe}
                  onClick={() => fixerMode(categorie.id, "idle")}
                >
                  <X className="size-5" />
                </BoutonIcone>
              </li>
            );
          }

          if (mode === "suppression") {
            return (
              <li
                key={categorie.id}
                className="flex min-h-14 flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-3"
              >
                <p className="text-sm">
                  Supprimer « {categorie.nom} » ? Impossible s&apos;il y a déjà
                  des dépenses.
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    className="h-11 flex-1"
                    disabled={occupe}
                    onClick={() => void confirmerSuppression(categorie.id)}
                  >
                    {occupe ? "Suppression…" : "Supprimer"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 flex-1"
                    disabled={occupe}
                    onClick={() => fixerMode(categorie.id, "idle")}
                  >
                    Annuler
                  </Button>
                </div>
              </li>
            );
          }

          return (
            <li
              key={categorie.id}
              className="flex min-h-14 items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-2 py-2"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2 pl-1">
                <span
                  className={cn(
                    "truncate text-sm font-medium",
                    !categorie.actif && "text-muted-foreground",
                  )}
                >
                  {categorie.nom}
                </span>
                {!categorie.actif ? (
                  <Badge variant="outline" className="h-6 shrink-0">
                    Inactive
                  </Badge>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center">
                <BoutonIcone
                  ariaLabel={`Modifier ${categorie.nom}`}
                  disabled={occupe}
                  onClick={() => {
                    setNomsEdition((actuel) => ({
                      ...actuel,
                      [categorie.id]: categorie.nom,
                    }));
                    fixerMode(categorie.id, "edition");
                    setMessage(null);
                  }}
                >
                  <Pencil className="size-4" />
                </BoutonIcone>
                <BoutonIcone
                  ariaLabel={
                    categorie.actif
                      ? `Désactiver ${categorie.nom}`
                      : `Activer ${categorie.nom}`
                  }
                  disabled={occupe}
                  onClick={() => void basculer(categorie.id, !categorie.actif)}
                >
                  {categorie.actif ? (
                    <Ban className="size-4" />
                  ) : (
                    <Power className="size-4" />
                  )}
                </BoutonIcone>
                <BoutonIcone
                  ariaLabel={`Supprimer ${categorie.nom}`}
                  disabled={occupe}
                  destructif
                  onClick={() => {
                    fixerMode(categorie.id, "suppression");
                    setMessage(null);
                  }}
                >
                  <Trash className="size-4" />
                </BoutonIcone>
              </div>
            </li>
          );
        })}
      </ul>

      <form
        noValidate
        className="flex flex-col gap-3 border-t border-border pt-4"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="nom-categorie">Nouvelle catégorie</Label>
          <Input
            id="nom-categorie"
            autoComplete="off"
            className="h-14 bg-secondary/70"
            aria-invalid={form.formState.errors.nom ? true : undefined}
            {...form.register("nom")}
          />
          {form.formState.errors.nom ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {form.formState.errors.nom.message}
            </p>
          ) : null}
        </div>
        <MessageFormulaire message={message} />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Ajout…" : "Ajouter"}
        </Button>
      </form>
    </div>
  );
}

function BoutonIcone({
  ariaLabel,
  children,
  disabled,
  destructif,
  onClick,
}: {
  ariaLabel: string;
  children: ReactNode;
  disabled?: boolean;
  destructif?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex size-12 shrink-0 items-center justify-center rounded-xl touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        destructif
          ? "text-destructive hover:bg-destructive/10"
          : "text-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}
