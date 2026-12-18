"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { enregistrerPaiementAction } from "@/app/(espace)/reglages/actions";
import { MessageFormulaire } from "@/components/reglages/champ";
import { notifierSucces } from "@/components/ui/notifier";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { schemaPaiement } from "@/lib/reglages/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";

type Valeurs = z.infer<typeof schemaPaiement>;

export function FormulairePaiement({
  jourLimite,
  seuilRetardMois,
  telephone,
}: {
  jourLimite: number;
  seuilRetardMois: number;
  telephone: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/reglages/schema").then((module) => module.schemaPaiement),
    ),
    defaultValues: { jourLimite, seuilRetardMois, telephone },
  });

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await enregistrerPaiementAction({
      jourLimite: Number(valeurs.jourLimite),
      seuilRetardMois: Number(valeurs.seuilRetardMois),
      telephone: valeurs.telephone,
    });
    if (!resultat.ok) {
      if (resultat.champs) {
        for (const [champ, texte] of Object.entries(resultat.champs)) {
          form.setError(champ as keyof Valeurs, { message: texte });
        }
      }
      setMessage(resultat.message ?? null);
      return;
    }
    setMessage(resultat.message);
    notifierSucces(resultat.message);
    router.refresh();
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="jour-limite">Jour limite</Label>
          <Input
            id="jour-limite"
            type="number"
            inputMode="numeric"
            min={1}
            max={28}
            className="h-14 bg-secondary/70"
            aria-invalid={
              form.formState.errors.jourLimite ? true : undefined
            }
            {...form.register("jourLimite", { valueAsNumber: true })}
          />
          <p className="text-xs text-muted-foreground">Entre 1 et 28</p>
          {form.formState.errors.jourLimite ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {form.formState.errors.jourLimite.message}
            </p>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="seuil-retard">Seuil retard</Label>
          <Input
            id="seuil-retard"
            type="number"
            inputMode="numeric"
            min={1}
            max={12}
            className="h-14 bg-secondary/70"
            aria-invalid={
              form.formState.errors.seuilRetardMois ? true : undefined
            }
            {...form.register("seuilRetardMois", { valueAsNumber: true })}
          />
          <p className="text-xs text-muted-foreground">1 à 12 mois</p>
          {form.formState.errors.seuilRetardMois ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {form.formState.errors.seuilRetardMois.message}
            </p>
          ) : null}
        </div>
      </div>

      <p className="rounded-xl border border-border bg-secondary/50 px-3 py-3 text-sm leading-relaxed text-muted-foreground">
        En dessous du seuil : Alerte. À partir de ce nombre : En retard.
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="telephone-tresorier">Numéro du trésorier</Label>
        <Input
          id="telephone-tresorier"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+237 6XX XX XX XX"
          className="h-14 bg-secondary/70"
          aria-invalid={form.formState.errors.telephone ? true : undefined}
          {...form.register("telephone")}
        />
        {form.formState.errors.telephone ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {form.formState.errors.telephone.message}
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
        {form.formState.isSubmitting ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}
