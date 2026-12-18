"use client";

import { TypeMesure } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { creerMesure } from "@/app/(espace)/mesures/actions";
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
import { resolverZod } from "@/lib/forms/resolver-differe";
import type { creerSchemaAjoutMesure } from "@/lib/mesures/schema";
import { UNITES_TYPE } from "@/lib/mesures/unites";

type Valeurs = z.infer<ReturnType<typeof creerSchemaAjoutMesure>>;

export function FormulaireMesure({
  type,
  aujourdhui,
}: {
  type: TypeMesure;
  aujourdhui: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const unite = UNITES_TYPE[type];
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/mesures/schema").then((module) =>
        module.creerSchemaAjoutMesure(
          new Date(`${aujourdhui}T00:00:00.000Z`),
        ),
      ),
    ),
    defaultValues: {
      type,
      date: aujourdhui,
      valeur: "",
      note: "",
    },
  });

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await creerMesure({
      type,
      date: valeurs.date,
      valeur: valeurs.valeur,
      note: valeurs.note ?? "",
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
    notifierSucces("Mesure enregistrée.");
    form.reset({ type, date: aujourdhui, valeur: "", note: "" });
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
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  max={aujourdhui}
                  className="min-h-12"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="valeur"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Valeur ({unite})</FormLabel>
              <FormControl>
                <Input
                  inputMode={type === TypeMesure.POIDS ? "decimal" : "numeric"}
                  placeholder={type === TypeMesure.POIDS ? "72,5" : "175"}
                  className="min-h-12"
                  autoComplete="off"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note (optionnel)</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  className="min-h-12"
                  maxLength={120}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {message ? (
          <p className="text-sm text-destructive" role="alert">
            {message}
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          Enregistrer
        </Button>
      </form>
    </Form>
  );
}
