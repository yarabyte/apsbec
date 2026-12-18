"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { changerPin } from "@/app/(espace)/ma-situation/actions";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { notifierSucces } from "@/components/ui/notifier";
import type { creerSchemaChangementPin } from "@/lib/espace/pin-schema";
import { resolverZod } from "@/lib/forms/resolver-differe";

type Valeurs = z.infer<ReturnType<typeof creerSchemaChangementPin>>;

function chiffres(valeur: string) {
  return valeur.replace(/\D/g, "").slice(0, 6);
}

export function FormulairePin({ sixChiffres }: { sixChiffres: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/espace/pin-schema").then((module) =>
        module.creerSchemaChangementPin(sixChiffres),
      ),
    ),
    defaultValues: { ancien: "", nouveau: "", confirmation: "" },
  });

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await changerPin({
      ancien: valeurs.ancien,
      nouveau: valeurs.nouveau,
      confirmation: valeurs.confirmation,
    });
    if (!resultat.ok) {
      if (resultat.champs) {
        for (const [champ, texte] of Object.entries(resultat.champs)) {
          form.setError(champ as keyof Valeurs, { message: texte });
        }
      }
      if (resultat.message) setMessage(resultat.message);
      return;
    }
    notifierSucces("Votre code a été changé.");
    router.push(resultat.vers);
    router.refresh();
  }

  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="ancien"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Code actuel</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  pattern="[0-9]*"
                  maxLength={6}
                  onChange={(event) => {
                    field.onChange(chiffres(event.target.value));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="nouveau"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nouveau code</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  pattern="[0-9]*"
                  maxLength={6}
                  onChange={(event) => {
                    field.onChange(chiffres(event.target.value));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmation"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirmation du nouveau code</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  pattern="[0-9]*"
                  maxLength={6}
                  onChange={(event) => {
                    field.onChange(chiffres(event.target.value));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {message ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {message}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </form>
    </Form>
  );
}
