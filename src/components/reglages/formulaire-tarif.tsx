"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { ajouterTarifAction } from "@/app/(espace)/reglages/actions";
import { classeChamp, MessageFormulaire } from "@/components/reglages/champ";
import { notifierSucces } from "@/components/ui/notifier";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseIsoDate } from "@/lib/dates-civiles";
import type { creerSchemaTarif } from "@/lib/reglages/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";
import {
  apercuTarif,
  dateEffetAutorisee,
  lireMoisEffet,
} from "@/lib/reglages/tarifs";

type Valeurs = z.infer<ReturnType<typeof creerSchemaTarif>>;

export function FormulaireTarif({
  aujourdhui,
  moisMin,
}: {
  aujourdhui: string;
  moisMin: string;
}) {
  const router = useRouter();
  const jour = useMemo(
    () => parseIsoDate(aujourdhui) ?? new Date(Date.UTC(2000, 0, 1)),
    [aujourdhui],
  );
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/reglages/schema").then((module) =>
        module.creerSchemaTarif(jour),
      ),
    ),
    defaultValues: { type: "MENSUALITE", montant: "", mois: moisMin },
  });
  const [message, setMessage] = useState<string | null>(null);
  const type = form.watch("type");
  const mois = form.watch("mois");
  const date = lireMoisEffet(mois);
  const apercu =
    date && dateEffetAutorisee(date, jour) ? apercuTarif(type, date) : null;

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await ajouterTarifAction(valeurs);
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
    form.setValue("montant", "");
    router.refresh();
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="type-tarif">Type</Label>
        <select
          id="type-tarif"
          className={classeChamp}
          {...form.register("type")}
        >
          <option value="MENSUALITE">Mensualité</option>
          <option value="INSCRIPTION">Inscription annuelle</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="montant-tarif">Montant</Label>
          <Input
            id="montant-tarif"
            inputMode="numeric"
            autoComplete="off"
            placeholder="2 500"
            className="h-14 bg-secondary/70"
            aria-invalid={form.formState.errors.montant ? true : undefined}
            {...form.register("montant")}
          />
          {form.formState.errors.montant ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {form.formState.errors.montant.message}
            </p>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="mois-tarif">Mois d&apos;effet</Label>
          <Input
            id="mois-tarif"
            type="month"
            min={moisMin}
            className="h-14 bg-secondary/70"
            aria-invalid={form.formState.errors.mois ? true : undefined}
            {...form.register("mois")}
          />
          {form.formState.errors.mois ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {form.formState.errors.mois.message}
            </p>
          ) : null}
        </div>
      </div>

      {apercu ? (
        <p
          className="rounded-xl border border-border bg-secondary/50 px-3 py-3 text-sm leading-relaxed"
          aria-live="polite"
        >
          {apercu}
        </p>
      ) : null}

      <MessageFormulaire message={message} />

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? "Enregistrement…" : "Ajouter le tarif"}
      </Button>
    </form>
  );
}
