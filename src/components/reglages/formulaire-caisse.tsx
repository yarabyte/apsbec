"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { enregistrerSoldeInitialAction } from "@/app/(espace)/reglages/actions";
import { classeZone, MessageFormulaire } from "@/components/reglages/champ";
import { notifierSucces } from "@/components/ui/notifier";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatFCFA } from "@/lib/money";
import type { schemaCaisse } from "@/lib/reglages/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";

type Valeurs = z.infer<typeof schemaCaisse>;

export function FormulaireCaisse({ soldeInitial }: { soldeInitial: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/reglages/schema").then((module) => module.schemaCaisse),
    ),
    defaultValues: { soldeInitial, motif: "" },
  });
  const montant = Number(soldeInitial);
  const actuel = Number.isInteger(montant) ? formatFCFA(montant) : soldeInitial;

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await enregistrerSoldeInitialAction(valeurs);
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
    form.setValue("motif", "");
    router.refresh();
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="rounded-xl border border-border bg-secondary/50 px-4 py-4">
        <p className="text-sm text-muted-foreground">Solde initial actuel</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
          {actuel}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="solde-initial">Nouveau solde initial</Label>
        <Input
          id="solde-initial"
          inputMode="numeric"
          autoComplete="off"
          className="h-14 bg-secondary/70"
          aria-invalid={form.formState.errors.soldeInitial ? true : undefined}
          {...form.register("soldeInitial")}
        />
        {form.formState.errors.soldeInitial ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {form.formState.errors.soldeInitial.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="motif-caisse">Motif</Label>
        <textarea
          id="motif-caisse"
          className={classeZone}
          maxLength={500}
          aria-invalid={form.formState.errors.motif ? true : undefined}
          {...form.register("motif")}
        />
        {form.formState.errors.motif ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {form.formState.errors.motif.message}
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
        {form.formState.isSubmitting ? "Enregistrement…" : "Modifier le solde"}
      </Button>
    </form>
  );
}
